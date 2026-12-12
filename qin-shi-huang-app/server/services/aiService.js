/**
 * @file aiService.js
 * @description Handles communication with external AI providers.
 *
 * Gemini is the primary provider, with Groq serving as a
 * fallback when Gemini is unavailable or fails to respond.
 * Includes a background health probe that refreshes provider
 * availability every 5 minutes so live user requests never wait
 * on an unavailable model.
 *
 * All AI responses are expected to be valid JSON objects.
 */

const { GoogleGenAI } = require('@google/genai');

/**
 * Initialised Gemini API client, or null if no API key is configured.
 * @type {GoogleGenAI|null}
 */
const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  : null;

/**
 * Maximum time allowed for an individual AI provider request.
 * @type {number}
 */
const REQUEST_TIMEOUT_MS = 5000;

/**
 * Duration for which an unavailable model remains in cooldown.
 * @type {number}
 */
const MODEL_COOLDOWN_MS = 5 * 60 * 1000;

/**
 * Interval between background AI provider health checks.
 * @type {number}
 */
const HEALTH_CHECK_INTERVAL_MS = 5 * 60 * 1000;

/**
 * Tracks unavailable AI models and their cooldown expiry timestamps.
 * A value of Number.MAX_SAFE_INTEGER indicates permanent unavailability
 * until the server restarts.
 * @type {Map<string, number>}
 */
const modelCooldowns = new Map();

/**
 * Reference to the recurring background health-check timer.
 * @type {NodeJS.Timeout|null}
 */
let healthCheckTimer = null;

/**
- Checks whether a model is currently in cooldown or permanently disabled.
 *
- @param {string} key - Provider-prefixed model identifier.
- @returns {boolean}
 */
const isModelUnavailable = (key) => {
  const expiresAt = modelCooldowns.get(key);
  if (!expiresAt) return false;

  if (Date.now() > expiresAt) {
    modelCooldowns.delete(key);
    return false;
  }

  return true;
};

/**
- Marks a model as unavailable either permanently (404/400) or temporarily (timeout/503/429).
 *
- @param {string} key - Provider-prefixed model identifier.
- @param {boolean} permanent - Whether to disable until server restart.
 */
const markModelUnavailable = (key, permanent = false) => {
  const duration = permanent ? Number.MAX_SAFE_INTEGER : MODEL_COOLDOWN_MS;
  modelCooldowns.set(key, Date.now() + duration);
};

/**
- Wraps a promise with a strict timeout so a stalled provider fails fast.
 *
- @param {Promise<any>} promise - The async operation.
- @param {number} ms - Timeout in milliseconds.
- @param {string} label - Label for timeout error logs.
- @returns {Promise<any>}
 */
const withTimeout = (promise, ms, label) =>
  Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms)
    ),
  ]);

/**
- Sends a lightweight ping to Gemini models in the background to update
- cooldown states before live visitor requests arrive.
 *
- @returns {Promise<void>}
 */
const probeGeminiHealth = async () => {
  if (!ai) {
    console.log('[AI Warmup] GEMINI_API_KEY not set; using Groq only.');
    return;
  }

  const geminiModels = ['gemini-3.8-flash', 'gemini-4-hydrogen'];

  for (const model of geminiModels) {
    const cacheKey = `gemini:${model}`;

    // Skip models permanently disabled due to 404/400.
    if (modelCooldowns.get(cacheKey) === Number.MAX_SAFE_INTEGER) {
      continue;
    }

    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model,
          contents: 'Reply with {"ok":true}',
          config: {
            responseMimeType: 'application/json',
          },
        }),
        REQUEST_TIMEOUT_MS,
        `Warmup ${model}`
      );

      const parsed = JSON.parse(response.text);
      if (parsed && parsed.ok === true) {
        modelCooldowns.delete(cacheKey);
        console.log(`[AI Warmup] gemini:${model} healthy (ok: true)`);
      }
    } catch (err) {
      const isPermanent = err.status === 404 || err.status === 400;
      markModelUnavailable(cacheKey, isPermanent);
      console.warn(
        `[AI Warmup] gemini:${model} unavailable (${err.status || err.message}) — cooldown active`
      );
    }
  }
};

/**
 * Starts the background provider health checks immediately and
 * repeats them at the configured health-check interval.
 *
 * Prevents multiple health-check timers from being created.
 *
 * @returns {void}
 */
const startAiWarmup = () => {
  if (healthCheckTimer) return;

  // Run first check immediately on server boot without blocking startup.
  probeGeminiHealth();

  healthCheckTimer = setInterval(() => {
    probeGeminiHealth();
  }, HEALTH_CHECK_INTERVAL_MS);

  // Allow Node to exit cleanly when stopped even if timer is active.
  if (typeof healthCheckTimer.unref === 'function') {
    healthCheckTimer.unref();
  }
};

/**
- Sends a prompt to Groq using the available backup models.
 *
- @param {string} prompt - The prompt to send to Groq.
- @returns {Promise<{data: Object, model: string}>}
- @throws {Error} If no Groq API key is configured or all models fail.
 */
const callGroqJson = async (prompt) => {
  if (!process.env.GROQ_API_KEY) {
    throw new Error('GROQ_API_KEY not configured');
  }

  const groqModels = [
    'openai/gpt-oss-20b',
    'openai/gpt-oss-120b',
    'qwen/qwen3.8-27b',
  ];

  for (const model of groqModels) {
    const cacheKey = `groq:${model}`;
    if (isModelUnavailable(cacheKey)) continue;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(
        'https://api.groq.com/openai/v1/chat/completions',
        {
          method: 'POST',
          signal: controller.signal,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
          },
          body: JSON.stringify({
            model,
            messages: [
              {
                role: 'system',
                content:
                  'You are a backend service that outputs valid JSON objects only.',
              },
              {
                role: 'user',
                content: prompt,
              },
            ],
            response_format: {
              type: 'json_object',
            },
            temperature: 0.7,
          }),
        }
      );

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errBody = await response.text();
        console.warn(
          `[Groq Failover] ${model} failed (${response.status}): ${errBody}`
        );

        const isPermanent = response.status === 404 || response.status === 400;
        markModelUnavailable(cacheKey, isPermanent);
        continue;
      }

      const data = await response.json();

      return {
        data: JSON.parse(data.choices[0].message.content),
        model,
      };
    } catch (err) {
      clearTimeout(timeoutId);
      console.warn(`[Groq Failover] ${model} error:`, err.message);
      markModelUnavailable(cacheKey, false);
    }
  }

  throw new Error('All Groq backup models unavailable');
};

/**
- Generates a JSON response using Gemini, with Groq as a fast fallback.
 *
- @param {string} prompt - The prompt to send to the AI provider.
- @param {string} [preferredGeminiModel='gemini-3.8-flash']
- The preferred Gemini model.
 *
- @returns {Promise<{data: Object, provider: string}>}
- @throws {Error} If all configured AI providers fail.
 */
const callAiJson = async (
  prompt,
  preferredGeminiModel = 'gemini-3.8-flash'
) => {
  const geminiModels = [
    ...new Set([
      preferredGeminiModel,
      'gemini-3.8-flash',
      'gemini-4-hydrogen',
    ]),
  ];

  if (ai) {
    for (const model of geminiModels) {
      const cacheKey = `gemini:${model}`;
      if (isModelUnavailable(cacheKey)) continue;

      try {
        const response = await withTimeout(
          ai.models.generateContent({
            model,
            contents: prompt,
            config: {
              responseMimeType: 'application/json',
            },
          }),
          REQUEST_TIMEOUT_MS,
          `Gemini ${model}`
        );

        return {
          data: JSON.parse(response.text),
          provider: `gemini:${model}`,
        };
      } catch (err) {
        console.warn(
          `[Gemini Failover] ${model} failed (${err.status || err.message})`
        );

        const isPermanent = err.status === 404 || err.status === 400;
        markModelUnavailable(cacheKey, isPermanent);
      }
    }
  }

  const groqResult = await callGroqJson(prompt);

  return {
    data: groqResult.data,
    provider: `groq:${groqResult.model}`,
  };
};

module.exports = {
  callAiJson,
  callGroqJson,
  startAiWarmup,
};
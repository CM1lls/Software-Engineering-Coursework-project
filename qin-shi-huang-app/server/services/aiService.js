
/**
 * @file aiService.js
 * @description Handles communication with external AI providers.
 *
 * Gemini is the primary provider, with Groq serving as a
 * fallback when Gemini is unavailable or fails to respond.
 *
 * All AI responses are expected to be valid JSON objects.
 */

const { GoogleGenAI } = require('@google/genai');

// Initialise Gemini only when an API key is available.
const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  : null;


/**
 * Sends a prompt to Groq using the available backup models.
 *
 * Attempts each model in sequence until a successful response
 * is received. The response is parsed into a JavaScript object.
 *
 * @param {string} prompt - The prompt to send to Groq.
 * @returns {Promise<{data: Object, model: string}>}
 * The parsed JSON response and the model that generated it.
 * @throws {Error} If no Groq API key is configured or all
 * available Groq models fail.
 */
const callGroqJson = async (prompt) => {
  if (!process.env.GROQ_API_KEY) {
    throw new Error('GROQ_API_KEY not configured');
  }

  const groqModels = [
    'openai/gpt-oss-120b',
    'openai/gpt-oss-20b',
    'qwen/qwen3.8-27b',
  ];

  for (const model of groqModels) {
    try {
      const response = await fetch(
        'https://api.groq.com/openai/v1/chat/completions',
        {
          method: 'POST',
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

      if (!response.ok) {
        const errBody = await response.text();

        console.warn(
          `[Groq Failover] ${model} failed (${response.status}): ${errBody}`
        );

        continue;
      }

      const data = await response.json();

      return {
        data: JSON.parse(data.choices[0].message.content),
        model,
      };

    } catch (err) {
      console.warn(
        `[Groq Failover] ${model} error:`,
        err.message
      );
    }
  }

  throw new Error('All Groq backup models unavailable');
};


/**
 * Generates a JSON response using Gemini, with Groq as a fallback.
 *
 * Gemini models are attempted in the specified order. If all
 * Gemini attempts fail, the request is passed to Groq instead.
 *
 * @param {string} prompt - The prompt to send to the AI provider.
 * @param {string} [preferredGeminiModel='gemini-3.8-flash']
 * The preferred Gemini model.
 *
 * @returns {Promise<{data: Object, provider: string}>}
 * The parsed JSON response and the provider that generated it.
 *
 * @throws {Error} If all configured AI providers fail.
 */
const callAiJson = async (
  prompt,
  preferredGeminiModel = 'gemini-3.8-flash'
) => {

  const geminiModels = [
    ...new Set([
      preferredGeminiModel,
      'gemini-4-hydrogen',
    ]),
  ];

  if (ai) {
    for (const model of geminiModels) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
          },
        });

        return {
          data: JSON.parse(response.text),
          provider: `gemini:${model}`,
        };

      } catch (err) {
        console.warn(
          `[Gemini Failover] ${model} failed (${err.status || err.message})`
        );
      }
    }
  }

  console.log(
    '[AI Failover] Switching to backup provider: Groq...'
  );

  const groqResult = await callGroqJson(prompt);

  return {
    data: groqResult.data,
    provider: `groq:${groqResult.model}`,
  };
};


// Export the AI communication functions for use by other services.
module.exports = {
  callAiJson,
  callGroqJson,
};

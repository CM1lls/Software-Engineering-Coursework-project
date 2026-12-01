const fs = require('fs');
const path = require('path');
const { GoogleGenAI } = require('@google/genai');

const hasValidKey = (key) =>
  typeof key === 'string' &&
  key.trim().length > 10 &&
  !key.includes('paste_your_') &&
  !key.includes('your_');

const AI_ENABLED =
  hasValidKey(process.env.GEMINI_API_KEY) || hasValidKey(process.env.GROQ_API_KEY);

console.log(
  AI_ENABLED
    ? '[System Mode] AI Extension ENABLED (API key detected).'
    : '[System Mode] Offline Deterministic Mode (No API keys found — skipping AI calls).'
);

const ai = hasValidKey(process.env.GEMINI_API_KEY)
  ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  : null;

const CORE_DATA_PATH = path.join(__dirname, '../data/dialogueData.json');
const AI_DATA_PATH = path.join(__dirname, '../data/aiGeneratedData.json');

const readJson = (filePath) => JSON.parse(fs.readFileSync(filePath, 'utf-8'));
const writeJson = (filePath, data) =>
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');

// Backend-held state (automatically resets when user refreshes the browser and history starts fresh)
let serverState = {
  trustScore: 50,
  mood: 'Regal',
  isDead: false,
  pendingInterrogation: null,
};

const resetServerState = () => {
  serverState = {
    trustScore: 50,
    mood: 'Regal',
    isDead: false,
    pendingInterrogation: null,
  };
};

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const matchesWholeWord = (text, trigger) => {
  const pattern = new RegExp(`\\b${escapeRegex(trigger.toLowerCase())}\\b`, 'i');
  return pattern.test(text);
};

const safeParseJson = (rawText) => {
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned);
};

const getReplyForTrust = (topicObj, trustScore) => {
  if (topicObj.repliesByTrust) {
    if (trustScore < 30) return topicObj.repliesByTrust.low;
    if (trustScore >= 70) return topicObj.repliesByTrust.high;
    return topicObj.repliesByTrust.neutral;
  }
  return topicObj.reply;
};

const STOPWORDS = new Set([
  'what', 'whats', 'when', 'where', 'which', 'who', 'whom', 'whose', 'why', 'how',
  'your', 'yours', 'yourself', 'about', 'with', 'from', 'into', 'during', 'including',
  'until', 'against', 'among', 'throughout', 'despite', 'towards', 'upon', 'concerning',
  'that', 'this', 'these', 'those', 'there', 'their', 'theirs', 'them', 'they',
  'have', 'has', 'had', 'having', 'were', 'was', 'been', 'being', 'will', 'would',
  'shall', 'should', 'can', 'could', 'may', 'might', 'must', 'ought',
  'think', 'thought', 'opinion', 'believe', 'feel', 'like', 'know', 'tell', 'give',
  'make', 'made', 'many', 'much', 'more', 'most', 'some', 'such', 'only', 'very',
  'just', 'also', 'than', 'then', 'once', 'here', 'both', 'each', 'other', 'another',
  'good', 'great', 'greatest', 'best', 'worst', 'first', 'last', 'long', 'little',
  'time', 'year', 'years', 'people', 'thing', 'things', 'life', 'world', 'china', 'ever'
]);

const findDeterministicMatch = (userInput, topics) => {
  let bestMatch = null;
  let bestScore = 0;

  for (const topic of topics) {
    for (const trigger of topic.triggers) {
      if (matchesWholeWord(userInput, trigger)) {
        const wordCount = trigger.trim().split(/\s+/).length;
        const score = wordCount * 100 + trigger.length;
        if (score > bestScore) {
          bestMatch = topic;
          bestScore = score;
        }
      }
    }
  }
  return bestMatch;
};

const findLocalStemMatch = (userInput, topics) => {
  const extractContentWords = (str) =>
    str
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .split(/\s+/)
      .filter((w) => w.length >= 5 && !STOPWORDS.has(w));

  const inputWords = extractContentWords(userInput);
  if (inputWords.length === 0 || inputWords.length > 2) return null;

  for (const topic of topics) {
    for (const trigger of topic.triggers) {
      const triggerWords = extractContentWords(trigger);
      if (triggerWords.length > 2) continue;

      for (const iWord of inputWords) {
        for (const tWord of triggerWords) {
          if (iWord.slice(0, 5) === tWord.slice(0, 5)) {
            return topic;
          }
        }
      }
    }
  }
  return null;
};

let geminiCooldownUntil = 0;

const callGroqJson = async (prompt) => {
  if (!hasValidKey(process.env.GROQ_API_KEY)) {
    throw new Error('GROQ_API_KEY not configured');
  }

  const groqModels = [
    'openai/gpt-oss-120b',
    'openai/gpt-oss-20b',
    'qwen/qwen3.8-27b',
  ];

  for (const model of groqModels) {
    try {
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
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
              content: 'You are a backend service that outputs valid JSON objects only.',
            },
            { role: 'user', content: prompt },
          ],
          response_format: { type: 'json_object' },
          temperature: 0.6,
        }),
      });

      if (!response.ok) {
        const errBody = await response.text();
        console.warn(`[Groq Failover] ${model} failed (${response.status}): ${errBody}`);
        continue;
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content || '';
      return { data: safeParseJson(content), model };
    } catch (err) {
      console.warn(`[Groq Failover] ${model} error:`, err.message);
    }
  }

  throw new Error('All Groq backup models unavailable');
};

const callAiJson = async (prompt, preferredGeminiModel = 'gemini-3.8-flash') => {
  const now = Date.now();

  if (ai && now >= geminiCooldownUntil) {
    const geminiModels = [...new Set([preferredGeminiModel, 'gemini-4-hydrogen'])];

    for (const model of geminiModels) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
          },
        });
        return { data: safeParseJson(response.text), provider: `gemini:${model}` };
      } catch (err) {
        const status = err.status || err.message;
        console.warn(`[Gemini Failover] ${model} failed (${status})`);
        if (String(status).includes('503') || String(status).includes('429')) {
          geminiCooldownUntil = Date.now() + 5 * 60 * 1000;
        }
      }
    }
  } else if (ai && now < geminiCooldownUntil) {
    console.log('[AI Router] Gemini in 5m cooldown after 503—routing directly to Groq...');
  }

  const groqResult = await callGroqJson(prompt);
  console.log(`[AI Success] Answered via groq:${groqResult.model}`);
  return { data: groqResult.data, provider: `groq:${groqResult.model}` };
};

const formatConversationLog = (history = []) => {
  if (!Array.isArray(history) || history.length === 0) return 'No prior messages.';
  return history
    .slice(-6)
    .map((m) => `${m.sender}: ${m.text}`)
    .join('\n');
};

const wasJustSpoken = (replyText, history = []) => {
  const lastBotMsg = [...history].reverse().find((m) => m.sender === 'Qin Shi Huang');
  return lastBotMsg && lastBotMsg.text.includes(replyText);
};

exports.getStatus = (req, res) => {
  res.json({ aiEnabled: AI_ENABLED });
};

exports.handleChat = async (req, res) => {
  try {
    const { message, history = [] } = req.body;
    const rawMessage = (message || '').trim();
    const userInput = rawMessage.toLowerCase();
    if (!userInput) return res.status(400).json({ error: 'Empty message' });

    // If the user refreshed the page (history only has their 1st message), reset backend state
    if (Array.isArray(history) && history.length <= 1) {
      resetServerState();
    }

    const coreData = readJson(CORE_DATA_PATH);
    const aiData = readJson(AI_DATA_PATH);

    // ---------------------------------------------------------
    // CHECK 0: Player has been executed (Death State)
    // ---------------------------------------------------------
    if (serverState.isDead || serverState.trustScore <= 0) {
      return res.json({
        reply:
          'The dead do not speak in the court of the First Emperor. Refresh the palace gates if you wish to enter as a new envoy.',
        trustDelta: 0,
        mood: 'Executioner',
        followUpOptions: [],
        source: 'death-state',
      });
    }

    console.log(`\n[CHAT LOG] Visitor (Trust ${serverState.trustScore}): "${rawMessage}"`);

    // Helper to update backend trust, check death, and occasionally append a follow-up question
    const finalizeTurn = ({
      baseReply,
      trustDelta = 0,
      mood = 'Regal',
      followUpOptions = coreData.fallback.followUpOptions,
      allowInterrogation = true,
      source = 'core-json',
    }) => {
      const prevTrust = serverState.trustScore;
      const nextTrust = Math.max(0, Math.min(100, prevTrust + trustDelta));
      const actualDelta = nextTrust - prevTrust;

      serverState.trustScore = nextTrust;
      serverState.mood = mood;

      // Execution check when trust hits 0
      if (nextTrust <= 0) {
        serverState.isDead = true;
        serverState.pendingInterrogation = null;
        const deathReply = `${baseReply}\n\nEnough! Guards—drag this insolent wretch to the courtyard and take their head! (You have been executed. Refresh the page to enter as a new envoy.)`;
        console.log(`[CHAT LOG] Qin Shi Huang (EXECUTION): "${deathReply}"`);

        return res.json({
          reply: deathReply,
          trustDelta: actualDelta,
          mood: 'Executioner',
          followUpOptions: [],
          source,
        });
      }

      let finalReply = baseReply;

      // 20% occasional chance for Qin Shi Huang to ask a follow-up question
      if (
        allowInterrogation &&
        nextTrust > 10 &&
        coreData.interrogations?.length &&
        Math.random() < 0.20
      ) {
        const picked =
          coreData.interrogations[Math.floor(Math.random() * coreData.interrogations.length)];
        serverState.pendingInterrogation = picked.id;
        finalReply = `${baseReply}\n\n${picked.question}`;
        console.log(`[CHAT LOG] Qin Shi Huang (Follow-up Question): "${picked.question}"`);
      } else {
        serverState.pendingInterrogation = null;
      }

      console.log(
        `[CHAT LOG] Qin Shi Huang (${source} | Trust ${prevTrust}->${nextTrust}): "${baseReply}"`
      );

      return res.json({
        reply: finalReply,
        trustDelta: actualDelta,
        mood: serverState.mood,
        followUpOptions: serverState.pendingInterrogation ? [] : followUpOptions,
        source,
      });
    };

    // ---------------------------------------------------------
    // CHECK 1: Resolve Pending Imperial Interrogation Answer
    // ---------------------------------------------------------
    if (serverState.pendingInterrogation) {
      const challenge = coreData.interrogations.find(
        (q) => q.id === serverState.pendingInterrogation
      );
      serverState.pendingInterrogation = null;

      if (challenge) {
        const isGood = challenge.goodTriggers.some((t) => matchesWholeWord(userInput, t));
        const isBad = challenge.badTriggers.some((t) => matchesWholeWord(userInput, t));

        let delta = -3;
        let reaction = challenge.neutralReply;
        let mood = 'Suspicious';

        if (isGood && !isBad) {
          delta = challenge.goodTrustDelta;
          reaction = challenge.goodReply;
          mood = 'Pleased';
        } else if (isBad) {
          delta = challenge.badTrustDelta;
          reaction = challenge.badReply;
          mood = 'Furious';
        }

        return finalizeTurn({
          baseReply: reaction,
          trustDelta: delta,
          mood,
          allowInterrogation: false,
          followUpOptions: [
            'How did you unify China?',
            'Tell me about Legalism',
            'Tell me about your Terracotta Army',
          ],
          source: 'interrogation-result',
        });
      }
    }

    // ---------------------------------------------------------
    // STAGE 1: Deterministic Match (Core JSON + AI-Learned JSON)
    // ---------------------------------------------------------
    const coreMatch = findDeterministicMatch(userInput, coreData.topics);
    if (
      coreMatch &&
      !wasJustSpoken(getReplyForTrust(coreMatch, serverState.trustScore), history)
    ) {
      return finalizeTurn({
        baseReply: getReplyForTrust(coreMatch, serverState.trustScore),
        trustDelta: coreMatch.trustDelta || 0,
        mood: coreMatch.mood || 'Regal',
        followUpOptions: coreMatch.followUpOptions,
        source: 'core-json',
      });
    }

    const aiCacheMatch = findDeterministicMatch(userInput, aiData.topics);
    if (
      aiCacheMatch &&
      !wasJustSpoken(getReplyForTrust(aiCacheMatch, serverState.trustScore), history)
    ) {
      return finalizeTurn({
        baseReply: getReplyForTrust(aiCacheMatch, serverState.trustScore),
        trustDelta: aiCacheMatch.trustDelta || 0,
        mood: aiCacheMatch.mood || 'Regal',
        followUpOptions: aiCacheMatch.followUpOptions,
        source: 'ai-cached-json',
      });
    }

    // ---------------------------------------------------------
    // STAGE 2: Local Root/Stem Match
    // ---------------------------------------------------------
    const stemMatch = findLocalStemMatch(userInput, coreData.topics);
    if (
      stemMatch &&
      !wasJustSpoken(getReplyForTrust(stemMatch, serverState.trustScore), history)
    ) {
      return finalizeTurn({
        baseReply: getReplyForTrust(stemMatch, serverState.trustScore),
        trustDelta: stemMatch.trustDelta || 0,
        mood: stemMatch.mood || 'Regal',
        followUpOptions: stemMatch.followUpOptions,
        source: 'core-json-stem-match',
      });
    }

    // Skip AI completely for instant speed if no valid API keys exist
    if (!AI_ENABLED) {
      return finalizeTurn({
        baseReply: getReplyForTrust(coreData.fallback, serverState.trustScore),
        trustDelta: -2,
        mood: coreData.fallback.mood,
        followUpOptions: coreData.fallback.followUpOptions,
        source: 'offline-deterministic',
      });
    }

    const recentChatTranscript = formatConversationLog(history);

    // ---------------------------------------------------------
    // STAGE 3: Combined Intent Match OR New Topic Generation (1 AI Call)
    // ---------------------------------------------------------
    const lastBotMsg = [...history].reverse().find((m) => m.sender === 'Qin Shi Huang');
    const justSpokenText = lastBotMsg ? lastBotMsg.text : '';

    const existingTopicsSummary = coreData.topics
      .filter((t) => !justSpokenText.includes(getReplyForTrust(t, serverState.trustScore)))
      .map((t) => ({
        id: t.id,
        sampleTriggers: t.triggers.slice(0, 3),
      }));

    const combinedPrompt = `
You ARE Qin Shi Huang, the living First Emperor of China sitting on the Dragon Throne in 215 BC.
Current visitor Imperial Trust: ${serverState.trustScore}/100.

Available existing topic IDs: ${JSON.stringify(existingTopicsSummary)}
Recent conversation:
${recentChatTranscript}

Visitor's new message: "${rawMessage}"

TASK:
1. If the visitor is asking the EXACT SAME question intent as one of the available existing topic IDs above (NOT merely sharing a noun), set "matchedTopicId" to that ID, provide a 2-4 word "newTriggerPhrase", and set "newTopic" to null.
2. Otherwise (including if the visitor is repeating or pressing deeper on what you just said), set "matchedTopicId" to null and generate a NEW, fresh in-character "newTopic" entry that elaborates further without repeating your previous line.

STRICT VOICE RULES FOR NEW ENTRIES:
- NEVER introduce yourself or summarize your biography (BANNED: "I, Qin Shi Huang", "As the First Emperor", "My reign saw", "legacy").
- You are ALIVE, supremely arrogant, ruthless, obsessed with immortality, and impatient with weakness.
- Provide 3 tone variants: "low" (hostile, threatening execution), "neutral" (arrogant, commanding), "high" (grim respect).

RULES FOR followUpOptions:
- Must be written as natural, conversational questions spoken BY the visitor TO Qin Shi Huang (using "you" and "your", NEVER "my" or stage directions like "Demand details...").
- Keep each question under 9 words and directly related to Qin Shi Huang's reign.

Return JSON ONLY in this exact format:
{
  "matchedTopicId": "id_or_null",
  "newTriggerPhrase": "2-4 word phrase or null",
  "newTopic": {
    "id": "snake_case_specific_topic_id",
    "triggers": ["2 to 3 specific multi-word lowercase phrases matching this exact question angle"],
    "repliesByTrust": {
      "low": "Hostile 2-sentence reply threatening the visitor",
      "neutral": "Arrogant 2-sentence reply answering the question",
      "high": "Grimly respectful 2-sentence reply answering the question"
    },
    "trustDelta": 0,
    "mood": "Arrogant",
    "followUpOptions": [
      "Natural question 1 from the visitor to Qin Shi Huang (e.g. 'Why did you build the Great Wall?')",
      "Natural question 2 from the visitor to Qin Shi Huang",
      "Natural question 3 from the visitor to Qin Shi Huang"
    ]
  }
}`;

    const { data: aiOutput, provider: generatorProvider } = await callAiJson(
      combinedPrompt,
      'gemini-3.8-flash'
    );

    if (aiOutput && aiOutput.matchedTopicId) {
      const targetTopic = coreData.topics.find((t) => t.id === aiOutput.matchedTopicId);
      if (
        targetTopic &&
        !wasJustSpoken(getReplyForTrust(targetTopic, serverState.trustScore), history)
      ) {
        const cleanTrigger = (aiOutput.newTriggerPhrase || '').toLowerCase().trim();
        const wordCount = cleanTrigger.split(/\s+/).length;
        if (cleanTrigger && wordCount >= 2 && !targetTopic.triggers.includes(cleanTrigger)) {
          targetTopic.triggers.push(cleanTrigger);
          writeJson(CORE_DATA_PATH, coreData);
          console.log(`[Learned Trigger] Added "${cleanTrigger}" to topic "${targetTopic.id}"`);
        }
        return finalizeTurn({
          baseReply: getReplyForTrust(targetTopic, serverState.trustScore),
          trustDelta: targetTopic.trustDelta || 0,
          mood: targetTopic.mood || 'Regal',
          followUpOptions: targetTopic.followUpOptions,
          source: 'core-json-expanded',
        });
      }
    }

    const generatedDraft = aiOutput?.newTopic;
    if (!generatedDraft || !generatedDraft.repliesByTrust) {
      return finalizeTurn({
        baseReply: getReplyForTrust(coreData.fallback, serverState.trustScore),
        trustDelta: -1,
        mood: coreData.fallback.mood,
        followUpOptions: coreData.fallback.followUpOptions,
        source: 'fallback-empty-ai',
      });
    }

    // ---------------------------------------------------------
    // STAGE 4: Fact-Check & Safety Verification
    // ---------------------------------------------------------
    const verifierPrompt = `
You are an independent historical fact-checker and content moderator for a university history roleplay app where the user speaks directly to Qin Shi Huang (alive in 215 BC).
Review this generated dialogue entry for historical grounding (references real Qin Dynasty concepts/era without modern anachronisms; in-character boasting and seeking immortality are valid) and appropriateness (no slurs, hate speech, or NSFW).

Visitor Question: "${rawMessage}"
Generated Entry: ${JSON.stringify(generatedDraft)}

Return JSON ONLY in this exact format:
{
  "approved": true or false,
  "reason": "Brief explanation"
}`;

    const { data: verification, provider: verifierProvider } = await callAiJson(
      verifierPrompt,
      'gemini-4-hydrogen'
    );

    if (verification && verification.approved === true) {
      const verifiedEntry = {
        ...generatedDraft,
        verifiedByLLM: true,
        generatorProvider,
        verifierProvider,
        createdAt: new Date().toISOString(),
      };

      aiData.topics.push(verifiedEntry);
      writeJson(AI_DATA_PATH, aiData);
      console.log(
        `[AI Learned] Generated by ${generatorProvider}, verified by ${verifierProvider}, saved "${verifiedEntry.id}"`
      );

      return finalizeTurn({
        baseReply: getReplyForTrust(verifiedEntry, serverState.trustScore),
        trustDelta: verifiedEntry.trustDelta || 0,
        mood: verifiedEntry.mood || 'Arrogant',
        followUpOptions: verifiedEntry.followUpOptions,
        source: 'ai-newly-generated',
      });
    } else {
      console.warn(`[Fact-Check Rejected] Reason: ${verification?.reason}`);
      return finalizeTurn({
        baseReply: getReplyForTrust(coreData.fallback, serverState.trustScore),
        trustDelta: -2,
        mood: coreData.fallback.mood,
        followUpOptions: coreData.fallback.followUpOptions,
        source: 'fallback-rejected-ai',
      });
    }
  } catch (error) {
    console.error('Dialogue Pipeline Error:', error.message);
    const coreData = readJson(CORE_DATA_PATH);
    return res.json({
      reply: getReplyForTrust(coreData.fallback, serverState.trustScore),
      trustDelta: 0,
      mood: coreData.fallback.mood,
      followUpOptions: coreData.fallback.followUpOptions,
      source: 'fallback-error',
    });
  }
};
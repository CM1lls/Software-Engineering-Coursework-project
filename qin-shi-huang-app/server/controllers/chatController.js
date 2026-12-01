const fs = require('fs');
const path = require('path');
const { GoogleGenAI } = require('@google/genai');

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const CORE_DATA_PATH = path.join(__dirname, '../data/dialogueData.json');
const AI_DATA_PATH = path.join(__dirname, '../data/aiGeneratedData.json');

const readJson = (filePath) => JSON.parse(fs.readFileSync(filePath, 'utf-8'));
const writeJson = (filePath, data) =>
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const matchesWholeWord = (text, trigger) => {
  const pattern = new RegExp(`\\b${escapeRegex(trigger.toLowerCase())}\\b`, 'i');
  return pattern.test(text);
};

// Select reply variant based on current Imperial Trust (0-100)
const getReplyForTrust = (topicObj, trustScore) => {
  if (topicObj.repliesByTrust) {
    if (trustScore < 30) return topicObj.repliesByTrust.low;
    if (trustScore >= 70) return topicObj.repliesByTrust.high;
    return topicObj.repliesByTrust.neutral;
  }
  return topicObj.reply;
};

// Check if Imperial Trust dropped to 0 or below -> Execution / Death state
const evaluateDeathState = (replyText, newTrust, currentMood) => {
  if (newTrust <= 0) {
    return {
      reply: `${replyText}\n\n[EXECUTION ORDERED] "Enough! Guards—drag this insolent wretch to the courtyard and take their head!" Your Imperial Trust has fallen to 0. You have been executed.`,
      trustScore: 0,
      mood: 'Executioner',
      isDead: true,
      pendingInterrogation: null,
      followUpOptions: [],
    };
  }
  return {
    reply: replyText,
    trustScore: newTrust,
    mood: currentMood,
    isDead: false,
  };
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
          temperature: 0.7,
        }),
      });

      if (!response.ok) {
        const errBody = await response.text();
        console.warn(`[Groq Failover] ${model} failed (${response.status}): ${errBody}`);
        continue;
      }

      const data = await response.json();
      return { data: JSON.parse(data.choices[0].message.content), model };
    } catch (err) {
      console.warn(`[Groq Failover] ${model} error:`, err.message);
    }
  }

  throw new Error('All Groq backup models unavailable');
};

const callAiJson = async (prompt, preferredGeminiModel = 'gemini-3.8-flash') => {
  const geminiModels = [...new Set([preferredGeminiModel, 'gemini-4-hydrogen'])];

  if (process.env.GEMINI_API_KEY) {
    for (const model of geminiModels) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
          },
        });
        return { data: JSON.parse(response.text), provider: `gemini:${model}` };
      } catch (err) {
        console.warn(`[Gemini Failover] ${model} failed (${err.status || err.message})`);
      }
    }
  }

  console.log('[AI Failover] Switching to backup provider: Groq...');
  const groqResult = await callGroqJson(prompt);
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

// 35% random chance for Qin Shi Huang to turn the tables and interrogate the user
const maybeAppendInterrogation = (coreData, currentTrust, isDead) => {
  if (isDead || currentTrust <= 10 || !coreData.interrogations?.length) {
    return { extraQuestion: '', interrogationId: null };
  }

  const roll = Math.random();
  if (roll < 0.35) {
    const picked =
      coreData.interrogations[Math.floor(Math.random() * coreData.interrogations.length)];
    return {
      extraQuestion: `\n\n[IMPERIAL INTERROGATION] "${picked.question}"`,
      interrogationId: picked.id,
    };
  }

  return { extraQuestion: '', interrogationId: null };
};

exports.handleChat = async (req, res) => {
  try {
    const {
      message,
      history = [],
      trustScore = 50,
      isDead = false,
      pendingInterrogation = null,
    } = req.body;

    const rawMessage = (message || '').trim();
    const userInput = rawMessage.toLowerCase();
    if (!userInput) return res.status(400).json({ error: 'Empty message' });

    const coreData = readJson(CORE_DATA_PATH);
    const aiData = readJson(AI_DATA_PATH);

    // ---------------------------------------------------------
    // CHECK 0: Player is already dead / executed
    // ---------------------------------------------------------
    if (isDead || trustScore <= 0) {
      return res.json({
        reply: 'The dead do not speak in the court of the First Emperor. Begin a new audience if you dare.',
        trustScore: 0,
        mood: 'Executioner',
        isDead: true,
        pendingInterrogation: null,
        followUpOptions: [],
        source: 'death-state',
      });
    }

    console.log(`\n[CHAT LOG] Visitor (Trust ${trustScore}): "${rawMessage}"`);

    // ---------------------------------------------------------
    // CHECK 1: Resolve Pending Imperial Interrogation Answer
    // ---------------------------------------------------------
    if (pendingInterrogation) {
      const challenge = coreData.interrogations.find((q) => q.id === pendingInterrogation);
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

        const updatedTrust = Math.max(0, Math.min(100, trustScore + delta));
        const outcome = evaluateDeathState(reaction, updatedTrust, mood);

        console.log(
          `[CHAT LOG] Interrogation Result (${isGood ? 'GOOD' : isBad ? 'BAD' : 'NEUTRAL'}): Trust ${trustScore} -> ${updatedTrust}`
        );

        return res.json({
          ...outcome,
          trustDelta: delta,
          pendingInterrogation: null,
          followUpOptions: outcome.isDead
            ? []
            : [
                'How did you unify China?',
                'Tell me about Legalism',
                'Tell me about your Terracotta Army',
              ],
          source: 'interrogation-result',
        });
      }
    }

    // Helper to finalize a normal response, update trust, check death, and maybe ask a random question
    const finalizeTurn = (topicObj, sourceLabel) => {
      const baseReply = getReplyForTrust(topicObj, trustScore);
      const delta = topicObj.trustDelta || 0;
      const updatedTrust = Math.max(0, Math.min(100, trustScore + delta));
      const outcome = evaluateDeathState(baseReply, updatedTrust, topicObj.mood || 'Regal');

      const { extraQuestion, interrogationId } = maybeAppendInterrogation(
        coreData,
        outcome.trustScore,
        outcome.isDead
      );

      const finalReply = outcome.reply + extraQuestion;
      console.log(
        `[CHAT LOG] Qin Shi Huang (${sourceLabel} | Trust ${trustScore}->${outcome.trustScore}): "${finalReply}"`
      );

      return res.json({
        reply: finalReply,
        trustScore: outcome.trustScore,
        trustDelta: delta,
        mood: outcome.mood,
        isDead: outcome.isDead,
        pendingInterrogation: interrogationId,
        followUpOptions: outcome.isDead
          ? []
          : interrogationId
          ? ['Answer the Emperor directly...']
          : topicObj.followUpOptions || coreData.fallback.followUpOptions,
        source: sourceLabel,
      });
    };

    // ---------------------------------------------------------
    // STAGE 1: Deterministic Match (Core JSON + AI-Learned JSON)
    // ---------------------------------------------------------
    const coreMatch = findDeterministicMatch(userInput, coreData.topics);
    if (coreMatch && !wasJustSpoken(getReplyForTrust(coreMatch, trustScore), history)) {
      return finalizeTurn(coreMatch, 'core-json');
    }

    const aiCacheMatch = findDeterministicMatch(userInput, aiData.topics);
    if (aiCacheMatch && !wasJustSpoken(getReplyForTrust(aiCacheMatch, trustScore), history)) {
      return finalizeTurn(aiCacheMatch, 'ai-cached-json');
    }

    // ---------------------------------------------------------
    // STAGE 2A: Local Root/Stem Match
    // ---------------------------------------------------------
    const stemMatch = findLocalStemMatch(userInput, coreData.topics);
    if (stemMatch && !wasJustSpoken(getReplyForTrust(stemMatch, trustScore), history)) {
      return finalizeTurn(stemMatch, 'core-json-stem-match');
    }

    if (!process.env.GEMINI_API_KEY && !process.env.GROQ_API_KEY) {
      return finalizeTurn({ ...coreData.fallback, trustDelta: -2 }, 'fallback');
    }

    const recentChatTranscript = formatConversationLog(history);

    // ---------------------------------------------------------
    // STAGE 2B: Strict Intent Equivalence Check
    // ---------------------------------------------------------
    const existingTopicsSummary = coreData.topics.map((t) => ({
      id: t.id,
      sampleTriggers: t.triggers.slice(0, 4),
      replySummary: getReplyForTrust(t, 50).slice(0, 100),
    }));

    const semanticPrompt = `
You are a strict intent classifier for a Qin Shi Huang dialogue engine.
Recent conversation:
${recentChatTranscript}

Latest user input: "${rawMessage}"
Existing topics: ${JSON.stringify(existingTopicsSummary)}

Does the latest user input ask the EXACT SAME question/intent already answered by one of the existing topics?
Return JSON ONLY in this exact format:
{
  "matchedTopicId": "id_of_matching_topic_or_null",
  "newTriggerPhrase": "a specific 2-4 word lowercase phrase capturing the full intent"
}`;

    const { data: semanticResult } = await callAiJson(semanticPrompt, 'gemini-3.8-flash');

    if (semanticResult && semanticResult.matchedTopicId) {
      const targetTopic = coreData.topics.find((t) => t.id === semanticResult.matchedTopicId);
      if (targetTopic && !wasJustSpoken(getReplyForTrust(targetTopic, trustScore), history)) {
        const cleanTrigger = (semanticResult.newTriggerPhrase || '').toLowerCase().trim();
        const wordCount = cleanTrigger.split(/\s+/).length;
        if (cleanTrigger && wordCount >= 2 && !targetTopic.triggers.includes(cleanTrigger)) {
          targetTopic.triggers.push(cleanTrigger);
          writeJson(CORE_DATA_PATH, coreData);
          console.log(`[Learned Trigger] Added "${cleanTrigger}" to topic "${targetTopic.id}"`);
        }
        return finalizeTurn(targetTopic, 'core-json-expanded');
      }
    }

    // ---------------------------------------------------------
    // STAGE 3: Generate Specific New Topic with Trust Variants
    // ---------------------------------------------------------
    const generatorPrompt = `
You ARE Qin Shi Huang, the living First Emperor of China sitting on the Dragon Throne in 215 BC.
Current visitor Imperial Trust: ${trustScore}/100.

STRICT VOICE RULES:
1. NEVER introduce yourself or summarize your biography (BANNED: "I, Qin Shi Huang", "As the First Emperor", "My reign saw", "legacy").
2. You are ALIVE, supremely arrogant, ruthless, obsessed with immortality, and impatient with weakness.
3. Generate 3 tone variants based on trust level: "low" (hostile, threatening execution), "neutral" (arrogant, commanding), "high" (grim respect).
4. Recent conversation:
${recentChatTranscript}

Visitor's new message: "${rawMessage}"

Return JSON ONLY in this exact format:
{
  "id": "snake_case_specific_topic_id",
  "triggers": ["2 to 3 specific multi-word lowercase phrases matching this exact question angle"],
  "repliesByTrust": {
    "low": "Hostile 2-sentence reply threatening the visitor",
    "neutral": "Arrogant 2-sentence reply answering the question",
    "high": "Grimly respectful 2-sentence reply answering the question"
  },
  "trustDelta": 0,
  "mood": "Arrogant",
  "followUpOptions": ["Suggestion 1", "Suggestion 2", "Suggestion 3"]
}
Note: trustDelta must be an integer between -8 and 5.`;

    const { data: generatedDraft, provider: generatorProvider } = await callAiJson(
      generatorPrompt,
      'gemini-3.8-flash'
    );

    // ---------------------------------------------------------
    // STAGE 4: Fact-Check & Safety Verification
    // ---------------------------------------------------------
    const verifierPrompt = `
You are an independent historical fact-checker and content moderator for a university history roleplay app where the user speaks directly to Qin Shi Huang (alive in 215 BC).
Review this generated dialogue entry for historical grounding and appropriateness.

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

      return finalizeTurn(verifiedEntry, 'ai-newly-generated');
    } else {
      console.warn(`[Fact-Check Rejected] Reason: ${verification?.reason}`);
      return finalizeTurn({ ...coreData.fallback, trustDelta: -2 }, 'fallback-rejected-ai');
    }
  } catch (error) {
    console.error('Dialogue Pipeline Error:', error.message);
    const coreData = readJson(CORE_DATA_PATH);
    return res.json({
      reply: getReplyForTrust(coreData.fallback, 50),
      trustScore: 50,
      mood: coreData.fallback.mood,
      isDead: false,
      pendingInterrogation: null,
      followUpOptions: coreData.fallback.followUpOptions,
      source: 'fallback-error',
    });
  }
};
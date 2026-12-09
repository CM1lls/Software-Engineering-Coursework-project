
/**
 * @file topicMatchingService.js
 * @description Handles matching visitor questions against existing
 * dialogue topics.
 *
 * The matching process uses three stages:
 * 1. Deterministic matching against known trigger phrases.
 * 2. Local word-stem matching for short queries.
 * 3. AI-assisted intent matching for more nuanced questions.
 */

const { callAiJson } = require('./aiService');


// ---------------------------------------------------------
// CONSTANTS
// ---------------------------------------------------------

/**
 * Common English words excluded during local stem matching.
 *
 * These words generally provide little information about the
 * actual subject of a visitor's question.
 *
 * @type {Set<string>}
 */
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


// ---------------------------------------------------------
// HELPER FUNCTIONS
// ---------------------------------------------------------

/**
 * Escapes special regular-expression characters in a string.
 *
 * This ensures trigger phrases are treated as literal text
 * rather than regular-expression patterns.
 *
 * @param {string} str - The string to escape.
 * @returns {string} The escaped string.
 */
const escapeRegex = (str) =>
  str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');


/**
 * Checks whether a trigger phrase occurs as a whole-word
 * match within the visitor's message.
 *
 * @param {string} text - The visitor's message.
 * @param {string} trigger - The topic trigger phrase.
 * @returns {boolean} Whether the trigger phrase matches.
 */
const matchesWholeWord = (text, trigger) => {
  const pattern = new RegExp(
    `\\b${escapeRegex(trigger.toLowerCase())}\\b`,
    'i'
  );

  return pattern.test(text);
};


/**
 * Extracts meaningful content words from a string.
 *
 * Words shorter than five characters and common stopwords
 * are excluded to reduce irrelevant matches.
 *
 * @param {string} str - The text to process.
 * @returns {string[]} An array of meaningful words.
 */
const extractContentWords = (str) =>
  str
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .split(/\s+/)
    .filter((word) => word.length >= 5 && !STOPWORDS.has(word));


// ---------------------------------------------------------
// STAGE 1: DETERMINISTIC MATCHING
// ---------------------------------------------------------


/**
 * Searches existing topics for the most specific trigger match.
 *
 * Multi-word triggers receive priority over single-word triggers.
 * If multiple topics share the highest score, no match is returned
 * so that later semantic matching can resolve the ambiguity.
 *
 * @param {string} userInput - The visitor's message.
 * @param {Array<Object>} topics - Available dialogue topics.
 * @returns {Object|null} The best matching topic, or null.
 */
const findDeterministicMatch = (userInput, topics) => {
  let bestScore = 0;
  const bestMatches = new Map();

  for (const topic of topics) {
    for (const trigger of topic.triggers) {
      if (!matchesWholeWord(userInput, trigger)) {
        continue;
      }

      const wordCount = trigger.trim().split(/\s+/).length;
      const score = wordCount * 100 + trigger.length;

      if (score > bestScore) {
        bestScore = score;
        bestMatches.clear();
      }

      if (score === bestScore) {
        bestMatches.set(topic.id, topic);
      }
    }
  }

  // Only return a result when one topic clearly wins.
  return bestMatches.size === 1
    ? bestMatches.values().next().value
    : null;
};

// ---------------------------------------------------------
// STAGE 2: LOCAL WORD-STEM MATCHING
// ---------------------------------------------------------


/**
 * Attempts to match a short visitor query against existing topics
 * using the first five characters of meaningful words.
 *
 * If multiple topics match, the function returns null rather
 * than selecting an arbitrary topic.
 *
 * @param {string} userInput - The visitor's message.
 * @param {Array<Object>} topics - Available dialogue topics.
 * @returns {Object|null} A unique matching topic, or null.
 */
const findLocalStemMatch = (userInput, topics) => {
  const inputWords = extractContentWords(userInput);

  // Avoid fuzzy matching when the visitor asks a detailed question.
  if (inputWords.length === 0 || inputWords.length > 2) {
    return null;
  }

  const matchedTopics = new Map();

  for (const topic of topics) {
    for (const trigger of topic.triggers) {
      const triggerWords = extractContentWords(trigger);

      if (triggerWords.length > 2) continue;

      for (const inputWord of inputWords) {
        for (const triggerWord of triggerWords) {
          if (inputWord.slice(0, 5) === triggerWord.slice(0, 5)) {
            matchedTopics.set(topic.id, topic);
          }
        }
      }
    }
  }

  // Only return a result if exactly one topic matched.
  return matchedTopics.size === 1
    ? matchedTopics.values().next().value
    : null;
};



// ---------------------------------------------------------
// STAGE 3: AI-ASSISTED INTENT MATCHING
// ---------------------------------------------------------

/**
 * Determines whether a visitor's question expresses the same
 * intent as an existing dialogue topic.
 *
 * The AI is instructed to distinguish between questions that
 * share a subject but ask about different things.
 *
 * For example, asking about building the Great Wall is different
 * from asking about fighting the northern tribes.
 *
 * @param {string} rawMessage - The visitor's original message.
 * @param {string} recentChatTranscript - Recent conversation history.
 * @param {Array<Object>} topics - Existing dialogue topics.
 *
 * @returns {Promise<Object>} The AI's intent classification.
 */
const findSemanticMatch = async (
  rawMessage,
  recentChatTranscript,
  topics
) => {
  const existingTopicsSummary = topics.map((topic) => ({
    id: topic.id,
    sampleTriggers: topic.triggers.slice(0, 4),
    replySummary: topic.reply.slice(0, 100),
  }));

  const semanticPrompt = `
You are a strict intent classifier for a Qin Shi Huang dialogue engine.

Recent conversation:
${recentChatTranscript}

Latest user input: "${rawMessage}"

Existing topics: ${JSON.stringify(existingTopicsSummary)}

Does the latest user input ask the EXACT SAME question/intent
already answered by one of the existing topics?

IMPORTANT: Sharing a noun is NOT enough!

For example:
- "Why build the Great Wall?" and
  "Did you fight the northern tribes?" are DIFFERENT intents.
- "How did you unite China?" and
  "Tell me about unifying the kingdoms" are the SAME intent.

Return JSON ONLY in this exact format:
{
  "matchedTopicId": "id_of_matching_topic_or_null",
  "newTriggerPhrase": "a specific 2-4 word lowercase phrase capturing the full intent"
}`;

  const { data } = await callAiJson(
    semanticPrompt,
    'gemini-3.8-flash'
  );

  return data;
};


// ---------------------------------------------------------
// EXPORTS
// ---------------------------------------------------------

module.exports = {
  findDeterministicMatch,
  findLocalStemMatch,
  findSemanticMatch,
  matchesWholeWord,
  extractContentWords,
};

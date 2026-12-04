/**
 * @file dialogueService.js
 * @description Coordinates the complete Qin Shi Huang dialogue pipeline.
 *
 * Responsibilities:
 * 1. Load existing dialogue data.
 * 2. Search for deterministic and approximate topic matches.
 * 3. Perform AI-assisted semantic matching.
 * 4. Generate new dialogue when no suitable topic exists.
 * 5. Verify and validate generated dialogue.
 * 6. Save newly verified dialogue entries.
 *
 * This service acts as the central coordinator between the
 * application's supporting services.
 */

const {
  callAiJson,
} = require('./aiService');

const {
  findDeterministicMatch,
  findLocalStemMatch,
  findSemanticMatch,
} = require('./topicMatchingService');

const {
  generateDialogue,
  verifyDialogue,
} = require('./verificationService');

const {
  getCoreDialogueData,
  getAiDialogueData,
  saveCoreDialogueData,
  addAiDialogueTopic,
} = require('./dialogueDataService');


// ---------------------------------------------------------
// CONVERSATION HELPERS
// ---------------------------------------------------------

/**
 * Formats recent conversation history into a readable transcript.
 *
 * Only the six most recent messages are included to keep
 * AI prompts reasonably concise.
 *
 * @param {Array<Object>} history - Previous conversation messages.
 * @returns {string} Formatted conversation transcript.
 */
const formatConversationLog = (history = []) => {
  if (!Array.isArray(history) || history.length === 0) {
    return 'No prior messages.';
  }

  return history
    .slice(-6)
    .map((message) => `${message.sender}: ${message.text}`)
    .join('\n');
};


/**
 * Checks whether a candidate reply was already used in the
 * visitor's recent conversation.
 *
 * @param {string} replyText - Candidate dialogue response.
 * @param {Array<Object>} history - Previous conversation messages.
 * @returns {boolean} Whether the reply was just spoken.
 */
const wasJustSpoken = (replyText, history = []) => {
  const lastBotMessage = [...history]
    .reverse()
    .find((message) => message.sender === 'Qin Shi Huang');

  return Boolean(
    lastBotMessage && lastBotMessage.text === replyText
  );
};


// ---------------------------------------------------------
// AI RESPONSE VALIDATION
// ---------------------------------------------------------

/**
 * Checks whether an AI-generated dialogue entry has the
 * required structure and acceptable field values.
 *
 * This is a structural validation step, not a replacement
 * for the independent AI verification process.
 *
 * @param {Object} draft - AI-generated dialogue entry.
 * @returns {boolean} Whether the entry has a valid structure.
 */
const isValidDialogueDraft = (draft) => {
  if (!draft || typeof draft !== 'object' || Array.isArray(draft)) {
    return false;
  }

  const validId =
    typeof draft.id === 'string' &&
    /^[a-z0-9_]{1,80}$/i.test(draft.id);

  const validTriggers =
    Array.isArray(draft.triggers) &&
    draft.triggers.length >= 2 &&
    draft.triggers.length <= 5 &&
    draft.triggers.every(
      (trigger) =>
        typeof trigger === 'string' &&
        trigger.trim().length >= 3 &&
        trigger.trim().length <= 100
    );

  const validReply =
    typeof draft.reply === 'string' &&
    draft.reply.trim().length > 0 &&
    draft.reply.length <= 2000;

  const validMandarinReply =
    typeof draft.mandarinReply === 'string' &&
    draft.mandarinReply.trim().length > 0 &&
    draft.mandarinReply.length <= 2000;

  const validTrustDelta =
    Number.isInteger(draft.trustDelta) &&
    draft.trustDelta >= -5 &&
    draft.trustDelta <= 5;

  const validMood =
    typeof draft.mood === 'string' &&
    draft.mood.trim().length > 0 &&
    draft.mood.length <= 50;

  const validFollowUps =
    Array.isArray(draft.followUpOptions) &&
    draft.followUpOptions.length >= 1 &&
    draft.followUpOptions.length <= 5 &&
    draft.followUpOptions.every(
      (option) =>
        typeof option === 'string' &&
        option.trim().length > 0 &&
        option.length <= 200
    );

  return (
    validId &&
    validTriggers &&
    validReply &&
    validMandarinReply &&
    validTrustDelta &&
    validMood &&
    validFollowUps
  );
};


// ---------------------------------------------------------
// STAGE 1: DETERMINISTIC TOPIC MATCHING
// ---------------------------------------------------------

/**
 * Searches the original dialogue database for an exact
 * trigger phrase match.
 *
 * @param {string} userInput - Normalised visitor message.
 * @param {Object} coreData - Original dialogue database.
 * @param {Array<Object>} history - Conversation history.
 * @returns {Object|null} Matching response or null.
 */
const findCoreMatch = (userInput, coreData, history) => {
  const match = findDeterministicMatch(
    userInput,
    coreData.topics
  );

  if (match && !wasJustSpoken(match.reply, history)) {
    return {
      ...match,
      source: 'core-json',
    };
  }

  return null;
};


/**
 * Searches the AI-generated dialogue database for an exact
 * trigger phrase match.
 *
 * @param {string} userInput - Normalised visitor message.
 * @param {Object} aiData - AI-generated dialogue database.
 * @param {Array<Object>} history - Conversation history.
 * @returns {Object|null} Matching response or null.
 */
const findAiCacheMatch = (userInput, aiData, history) => {
  const match = findDeterministicMatch(
    userInput,
    aiData.topics
  );

  if (match && !wasJustSpoken(match.reply, history)) {
    return {
      ...match,
      source: 'ai-cached-json',
    };
  }

  return null;
};


/**
 * Searches the original dialogue database using approximate
 * word-stem matching.
 *
 * @param {string} userInput - Normalised visitor message.
 * @param {Object} coreData - Original dialogue database.
 * @param {Array<Object>} history - Conversation history.
 * @returns {Object|null} Matching response or null.
 */
const findStemMatch = (userInput, coreData, history) => {
  const match = findLocalStemMatch(
    userInput,
    coreData.topics
  );

  if (match && !wasJustSpoken(match.reply, history)) {
    return {
      ...match,
      source: 'core-json-stem-match',
    };
  }

  return null;
};


// ---------------------------------------------------------
// STAGE 2: SEMANTIC INTENT MATCHING
// ---------------------------------------------------------

/**
 * Uses AI to determine whether the visitor's question matches
 * the intent of an existing core dialogue topic.
 *
 * Newly discovered trigger phrases are saved to the core
 * dialogue database to improve future matching.
 *
 * @param {string} rawMessage - Original visitor message.
 * @param {string} transcript - Recent conversation transcript.
 * @param {Object} coreData - Original dialogue database.
 * @param {Array<Object>} history - Conversation history.
 * @returns {Promise<Object|null>} Matching response or null.
 */
const findSemanticTopicMatch = async (
  rawMessage,
  transcript,
  coreData,
  history
) => {
  const semanticResult = await findSemanticMatch(
    rawMessage,
    transcript,
    coreData.topics
  );

  if (
    !semanticResult ||
    typeof semanticResult.matchedTopicId !== 'string'
  ) {
    return null;
  }

  const targetTopic = coreData.topics.find(
    (topic) => topic.id === semanticResult.matchedTopicId
  );

  if (!targetTopic || wasJustSpoken(targetTopic.reply, history)) {
    return null;
  }

  const cleanTrigger = (
    semanticResult.newTriggerPhrase || ''
  ).toLowerCase().trim();

  const wordCount = cleanTrigger.split(/\s+/).length;

  // Only save specific multi-word trigger phrases.
  if (
    cleanTrigger &&
    wordCount >= 2 &&
    wordCount <= 4 &&
    cleanTrigger.length <= 100 &&
    !targetTopic.triggers.includes(cleanTrigger)
  ) {
    targetTopic.triggers.push(cleanTrigger);

    saveCoreDialogueData(coreData);

    console.log(
      `[Learned Trigger] Added "${cleanTrigger}" to topic "${targetTopic.id}"`
    );
  }

  return {
    ...targetTopic,
    source: 'core-json-expanded',
  };
};


// ---------------------------------------------------------
// STAGE 3: GENERATE NEW DIALOGUE
// ---------------------------------------------------------

/**
 * Generates a new dialogue entry, verifies it and saves it
 * to the AI-generated dialogue database.
 *
 * @param {string} rawMessage - Original visitor message.
 * @param {string} transcript - Recent conversation transcript.
 * @returns {Promise<Object>} Generated dialogue response.
 */
const generateAndSaveDialogue = async (
  rawMessage,
  transcript
) => {
  // Generate a new dialogue entry.
  const {
    data: generatedDraft,
    provider: generatorProvider,
  } = await generateDialogue(rawMessage, transcript);

  // Reject malformed AI-generated responses.
  if (!isValidDialogueDraft(generatedDraft)) {
    console.warn('[Dialogue Validation] Generated entry was invalid.');

    return null;
  }

  // Independently verify the generated response.
  const {
    data: verification,
    provider: verifierProvider,
  } = await verifyDialogue(rawMessage, generatedDraft);

  if (!verification || verification.approved !== true) {
    console.warn(
      `[Fact-Check Rejected] Reason: ${verification?.reason || 'No verification result'}`
    );

    return null;
  }

  // Prepare the verified entry for storage.
  const verifiedEntry = {
    ...generatedDraft,
    verifiedByLLM: true,
    generatorProvider,
    verifierProvider,
    createdAt: new Date().toISOString(),
  };

  // Save the new dialogue topic.
  addAiDialogueTopic(verifiedEntry);

  console.log(
    `[AI Learned] Saved new dialogue topic "${verifiedEntry.id}"`
  );

  return {
    ...verifiedEntry,
    source: 'ai-newly-generated',
  };
};


// ---------------------------------------------------------
// MAIN DIALOGUE PIPELINE
// ---------------------------------------------------------

/**
 * Processes a visitor's message and determines Qin Shi Huang's
 * response using the complete dialogue pipeline.
 *
 * The matching order is:
 *
 * 1. Original dialogue database.
 * 2. AI-generated dialogue database.
 * 3. Local word-stem matching.
 * 4. AI-assisted semantic matching.
 * 5. New AI-generated dialogue.
 *
 * @param {string} message - Visitor's message.
 * @param {Array<Object>} history - Previous conversation messages.
 *
 * @returns {Promise<Object>} The complete dialogue response,
 * including reply, mood, trustDelta and followUpOptions.
 */
const getDialogueResponse = async (message, history = []) => {
  const rawMessage = message.trim();
  const userInput = rawMessage.toLowerCase();

  if (!userInput) {
    throw new Error('Empty message');
  }

  console.log(`\n[CHAT LOG] Visitor: "${rawMessage}"`);

  // Load both dialogue databases.
  const coreData = getCoreDialogueData();
  const aiData = getAiDialogueData();

  // Ensure the expected database structure exists.
  if (
    !Array.isArray(coreData.topics) ||
    !Array.isArray(aiData.topics) ||
    !coreData.fallback ||
    typeof coreData.fallback.reply !== 'string'
  ) {
    throw new Error('Dialogue database has an invalid structure.');
  }

  // -------------------------------------------------------
  // STAGE 1: DETERMINISTIC MATCHING
  // -------------------------------------------------------

  let response = findCoreMatch(
    userInput,
    coreData,
    history
  );

  if (!response) {
    response = findAiCacheMatch(
      userInput,
      aiData,
      history
    );
  }

  if (!response) {
    response = findStemMatch(
      userInput,
      coreData,
      history
    );
  }

  // Return an existing topic match immediately.
  if (response) {
    console.log(`[CHAT LOG] Response source: ${response.source}`);

    return response;
  }

  // Prepare recent conversation history.
  const transcript = formatConversationLog(history);

  // -------------------------------------------------------
  // STAGE 2: SEMANTIC MATCHING
  // -------------------------------------------------------

  // Preserve the original fallback behaviour when no AI
  // providers have been configured.
  if (
    !process.env.GEMINI_API_KEY &&
    !process.env.GROQ_API_KEY
  ) {
    return {
      ...coreData.fallback,
      topicId: 'fallback',
      source: 'fallback',
    };
  }

  response = await findSemanticTopicMatch(
    rawMessage,
    transcript,
    coreData,
    history
  );

  if (response) {
    console.log(`[CHAT LOG] Response source: ${response.source}`);

    return response;
  }

  // -------------------------------------------------------
  // STAGE 3: GENERATE AND VERIFY NEW DIALOGUE
  // -------------------------------------------------------

  response = await generateAndSaveDialogue(
    rawMessage,
    transcript
  );

  // If generation or verification fails, use the original
  // fallback response.
  if (!response) {
    return {
      ...coreData.fallback,
      topicId: 'fallback',
      source: 'fallback-rejected-ai',
    };
  }

  console.log(
    `[CHAT LOG] Response source: ${response.source}`
  );

  return response;
};


// ---------------------------------------------------------
// EXPORTS
// ---------------------------------------------------------

module.exports = {
  getDialogueResponse,
};

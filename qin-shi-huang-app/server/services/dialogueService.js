/**
 * @file dialogueService.js
 * @description Coordinates the complete Qin Shi Huang dialogue pipeline.
 *
 * Responsibilities:
 * 1. Evaluate answers to active Emperor questions.
 * 2. Search deterministic, stem, and semantic topic matches.
 * 3. Generate and synchronously verify new dialogue entries.
 * 4. Attach pending Emperor questions cleanly.
 */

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

const {
  wasJustSpoken,
  isValidDialogueDraft,
} = require('./dialogueValidationService');

const {
  evaluateEmperorAnswer,
  attachEmperorQuestion,
} = require('./emperorQuestionService');

/**
 * Formats recent conversation history into a readable transcript.
 *
 * Only the six most recent messages are included.
 *
 * @param {Array<Object>} [history=[]] - Previous conversation messages.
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
 * Collects all unique trigger phrases from both dialogue databases
 * so newly generated entries avoid colliding with existing triggers.
 *
 * @param {Object} coreData - Original dialogue database.
 * @param {Object} aiData - AI-generated dialogue database.
 * @returns {Array<string>} Unique trigger phrases.
 */
const getAllExistingTriggers = (coreData, aiData) => {
  const triggers = new Set();

  [...(coreData.topics || []), ...(aiData.topics || [])].forEach((topic) => {
    if (Array.isArray(topic.triggers)) {
      topic.triggers.forEach((t) => triggers.add(t.toLowerCase().trim()));
    }
  });

  return Array.from(triggers);
};

/**
 * Uses AI to determine whether the visitor's message matches
 * the intent of an existing core dialogue topic.
 *
 * May also learn and save a new trigger phrase for the matched topic.
 *
 * @param {string} rawMessage - Original visitor message.
 * @param {string} transcript - Recent conversation transcript.
 * @param {Object} coreData - Original dialogue database.
 * @param {Array<Object>} history - Conversation history.
 * @returns {Promise<Object|null>} Matching dialogue response or null.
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

/**
 * Generates a new dialogue entry, validates and verifies it,
 * then saves it if verification succeeds.
 *
 * Records the AI providers used for generation and verification.
 *
 * @param {string} rawMessage - Original visitor message.
 * @param {string} transcript - Recent conversation transcript.
 * @param {Array<string>} [existingTriggers=[]] - Triggers already in use.
 * @returns {Promise<Object|null>} Verified dialogue response or null.
 */
const generateAndSaveDialogue = async (
  rawMessage,
  transcript,
  existingTriggers = []
) => {
  const {
    data: generatedDraft,
    provider: generatorProvider,
  } = await generateDialogue(rawMessage, transcript, existingTriggers);

  if (!isValidDialogueDraft(generatedDraft)) {
    console.warn('[Dialogue Validation] Generated entry was invalid.');
    return null;
  }

  if (generatedDraft.emperorQuestion === null) {
    delete generatedDraft.emperorQuestion;
  }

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

  const verifiedEntry = {
    ...generatedDraft,
    verifiedByLLM: true,
    generatorProvider,
    verifierProvider,
    createdAt: new Date().toISOString(),
  };

  addAiDialogueTopic(verifiedEntry);
  console.log(`[AI Learned] Saved new dialogue topic "${verifiedEntry.id}"`);

  return {
    ...verifiedEntry,
    source: 'ai-newly-generated',
  };
};

/**
 * Processes a visitor's message and determines Qin Shi Huang's
 * response using the complete dialogue pipeline.
 *
 * Evaluates pending questions, searches existing dialogue,
 * attempts semantic matching, and generates new verified dialogue
 * when no suitable existing response is found.
 *
 * @param {string} message - Visitor's message.
 * @param {Array<Object>} [history=[]] - Previous conversation messages.
 * @param {string|null} [pendingQuestion=null] - Topic ID of an unanswered question.
 * @returns {Promise<Object>} The complete dialogue response.
 * @throws {Error} If the message is empty or the dialogue database is invalid.
 */
const getDialogueResponse = async (
  message,
  history = [],
  pendingQuestion = null
) => {
  const rawMessage = message.trim();
  const userInput = rawMessage.toLowerCase();

  if (!userInput) {
    throw new Error('Empty message');
  }

  console.log(`\n[CHAT LOG] Visitor: "${rawMessage}"`);

  const coreData = getCoreDialogueData();
  const aiData = getAiDialogueData();

  if (
    !Array.isArray(coreData.topics) ||
    !Array.isArray(aiData.topics) ||
    !coreData.fallback ||
    typeof coreData.fallback.reply !== 'string'
  ) {
    throw new Error('Dialogue database has an invalid structure.');
  }

  // Stage 0: Evaluate answer to an active Emperor question.
  if (pendingQuestion) {
    const answerResponse = evaluateEmperorAnswer(
      userInput,
      pendingQuestion,
      coreData,
      aiData
    );

    if (answerResponse) {
      console.log(`[CHAT LOG] Response source: ${answerResponse.source}`);
      return answerResponse;
    }
  }

  // Stage 1: Deterministic & stem matching.
  const coreMatch = findDeterministicMatch(userInput, coreData.topics);
  let response =
    coreMatch && !wasJustSpoken(coreMatch.reply, history)
      ? { ...coreMatch, source: 'core-json' }
      : null;

  if (!response) {
    const aiMatch = findDeterministicMatch(userInput, aiData.topics);
    if (aiMatch && !wasJustSpoken(aiMatch.reply, history)) {
      response = { ...aiMatch, source: 'ai-cached-json' };
    }
  }

  if (!response) {
    const stemMatch = findLocalStemMatch(userInput, coreData.topics);
    if (stemMatch && !wasJustSpoken(stemMatch.reply, history)) {
      response = { ...stemMatch, source: 'core-json-stem-match' };
    }
  }

  if (response) {
    console.log(`[CHAT LOG] Response source: ${response.source}`);
    return attachEmperorQuestion(response, history);
  }

  // Stage 2: Semantic intent matching.
  const transcript = formatConversationLog(history);

  if (!process.env.GEMINI_API_KEY && !process.env.GROQ_API_KEY) {
    return {
      ...coreData.fallback,
      topicId: 'fallback',
      pendingQuestion: null,
      questionPrompt: null,
      questionMandarinPrompt: null,
      source: 'fallback',
    };
  }

  try {
    response = await findSemanticTopicMatch(
      rawMessage,
      transcript,
      coreData,
      history
    );
  } catch (error) {
    console.error(
      '[Dialogue Service] Semantic matching failed:',
      error.message
    );

    return {
      ...coreData.fallback,
      topicId: 'fallback',
      pendingQuestion: null,
      questionPrompt: null,
      questionMandarinPrompt: null,
      source: 'fallback-ai-unavailable',
    };
  }

  if (response) {
    console.log(`[CHAT LOG] Response source: ${response.source}`);
    return attachEmperorQuestion(response, history);
  }

  // Stage 3: Generate and verify new dialogue.
  const existingTriggers = getAllExistingTriggers(coreData, aiData);

  response = await generateAndSaveDialogue(
    rawMessage,
    transcript,
    existingTriggers
  );

  if (!response) {
    return {
      ...coreData.fallback,
      topicId: 'fallback',
      pendingQuestion: null,
      questionPrompt: null,
      questionMandarinPrompt: null,
      source: 'fallback-rejected-ai',
    };
  }

  console.log(`[CHAT LOG] Response source: ${response.source}`);
  return attachEmperorQuestion(response, history);
};

module.exports = {
  getDialogueResponse,
};
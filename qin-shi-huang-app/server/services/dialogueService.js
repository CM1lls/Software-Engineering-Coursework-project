/**
- @file dialogueService.js
- @description Coordinates the complete Qin Shi Huang dialogue pipeline.
 *
- Responsibilities:
- 1. Evaluate answers to active Emperor questions (core and AI-generated).
- 2. Load existing dialogue data.
- 3. Search for deterministic and approximate topic matches.
- 4. Perform AI-assisted semantic matching.
- 5. Generate new dialogue when no suitable topic exists.
- 6. Verify and validate generated dialogue.
- 7. Save newly verified dialogue entries.
 *
- This service acts as the central coordinator between the
- application's supporting services.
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
- Formats recent conversation history into a readable transcript.
 *
- Only the six most recent messages are included to keep
- AI prompts reasonably concise.
 *
- @param {Array<Object>} history - Previous conversation messages.
- @returns {string} Formatted conversation transcript.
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
- Checks whether a candidate reply was already used in the
- visitor's last 4 responses from Qin Shi Huang.
 *
- @param {string} replyText - Candidate dialogue response.
- @param {Array<Object>} history - Previous conversation messages.
- @returns {boolean} Whether the reply was recently spoken.
 */
const wasJustSpoken = (replyText, history = []) => {
  if (!replyText || !Array.isArray(history) || history.length === 0) {
    return false;
  }

  const recentBotMessages = history
    .filter((message) => message.sender === 'Qin Shi Huang')
    .slice(-4);

  return recentBotMessages.some(
    (message) =>
      typeof message.text === 'string' &&
      (message.text === replyText || message.text.startsWith(replyText))
  );
};


// ---------------------------------------------------------
// EMPEROR QUESTION HELPERS
// ---------------------------------------------------------

/**
- Evaluates a visitor's answer when Qin Shi Huang has asked a question.
- Searches both core and AI-generated topics.
 *
- @param {string} userInput - Normalised visitor message.
- @param {string} pendingQuestionId - Topic ID of the active question.
- @param {Object} coreData - Original dialogue database.
- @param {Object} aiData - AI-generated dialogue database.
- @returns {Object|null} Graded response or null if topic not found.
 */
const evaluateEmperorAnswer = (
  userInput,
  pendingQuestionId,
  coreData,
  aiData
) => {
  const allTopics = [
    ...(Array.isArray(coreData.topics) ? coreData.topics : []),
    ...(Array.isArray(aiData.topics) ? aiData.topics : []),
  ];

  const topic = allTopics.find((item) => item.id === pendingQuestionId);

  if (!topic || !topic.emperorQuestion) {
    return null;
  }

  const question = topic.emperorQuestion;
  const keywords = Array.isArray(question.acceptableKeywords)
    ? question.acceptableKeywords
    : [];

  const isCorrect = keywords.some((keyword) =>
    userInput.includes(keyword.toLowerCase().trim())
  );

  if (isCorrect) {
    return {
      id: `${topic.id}_answer_pass`,
      reply: question.successReply,
      mandarinReply: question.successMandarinReply,
      trustDelta: question.successTrustDelta ?? 3,
      mood: question.successMood || 'Pleased',
      followUpOptions: topic.followUpOptions || [],
      pendingQuestion: null,
      source: 'emperor-question-pass',
    };
  }

  return {
    id: `${topic.id}_answer_fail`,
    reply: question.failureReply,
    mandarinReply: question.failureMandarinReply,
    trustDelta: question.failureTrustDelta ?? -3,
    mood: question.failureMood || 'Furious',
    followUpOptions: topic.followUpOptions || [],
    pendingQuestion: null,
    source: 'emperor-question-fail',
  };
};


/**
- Attaches Qin Shi Huang's question to a matched topic response if available
- and not already asked in the conversation.
 *
- @param {Object} response - Matched dialogue response.
- @param {Array<Object>} history - Conversation history.
- @returns {Object} Response enriched with the Emperor's question if applicable.
 */
const attachEmperorQuestion = (response, history = []) => {
  if (!response || !response.emperorQuestion) {
    return {
      ...response,
      pendingQuestion: null,
    };
  }

  const question = response.emperorQuestion;

  if (!question.prompt || !question.mandarinPrompt) {
    return {
      ...response,
      pendingQuestion: null,
    };
  }

  const alreadyAsked = history.some(
    (msg) =>
      msg.sender === 'Qin Shi Huang' &&
      typeof msg.text === 'string' &&
      msg.text.includes(question.prompt)
  );

  if (alreadyAsked) {
    return {
      ...response,
      pendingQuestion: null,
    };
  }

  return {
    ...response,
    reply: `${response.reply}\n\n${question.prompt}`,
    mandarinReply: `${response.mandarinReply}\n\n${question.mandarinPrompt}`,
    followUpOptions:
      Array.isArray(question.suggestedAnswers) &&
      question.suggestedAnswers.length > 0
        ? question.suggestedAnswers
        : response.followUpOptions,
    pendingQuestion: response.id,
  };
};


// ---------------------------------------------------------
// AI RESPONSE VALIDATION
// ---------------------------------------------------------

/**
- Validates an optional emperorQuestion object on an AI draft.
 *
- @param {Object|null|undefined} question - Optional Emperor question object.
- @returns {boolean} Whether the question object is absent/null or structurally valid.
 */
const isValidEmperorQuestion = (question) => {
  if (question === undefined || question === null) {
    return true;
  }

  if (typeof question !== 'object' || Array.isArray(question)) {
    return false;
  }

  const validPrompt =
    typeof question.prompt === 'string' &&
    question.prompt.trim().length > 0 &&
    question.prompt.length <= 1000;

  const validMandarinPrompt =
    typeof question.mandarinPrompt === 'string' &&
    question.mandarinPrompt.trim().length > 0 &&
    question.mandarinPrompt.length <= 1000;

  const validKeywords =
    Array.isArray(question.acceptableKeywords) &&
    question.acceptableKeywords.length >= 1 &&
    question.acceptableKeywords.every(
      (kw) => typeof kw === 'string' && kw.trim().length > 0
    );

  const validSuggestedAnswers =
    Array.isArray(question.suggestedAnswers) &&
    question.suggestedAnswers.length >= 2 &&
    question.suggestedAnswers.length <= 4 &&
    question.suggestedAnswers.every(
      (ans) => typeof ans === 'string' && ans.trim().length > 0
    );

  const validSuccessReply =
    typeof question.successReply === 'string' &&
    question.successReply.trim().length > 0;

  const validSuccessMandarinReply =
    typeof question.successMandarinReply === 'string' &&
    question.successMandarinReply.trim().length > 0;

  const validFailureReply =
    typeof question.failureReply === 'string' &&
    question.failureReply.trim().length > 0;

  const validFailureMandarinReply =
    typeof question.failureMandarinReply === 'string' &&
    question.failureMandarinReply.trim().length > 0;

  return (
    validPrompt &&
    validMandarinPrompt &&
    validKeywords &&
    validSuggestedAnswers &&
    validSuccessReply &&
    validSuccessMandarinReply &&
    validFailureReply &&
    validFailureMandarinReply
  );
};


/**
- Checks whether an AI-generated dialogue entry has the
- required structure and acceptable field values.
 *
- This is a structural validation step, not a replacement
- for the independent AI verification process.
 *
- @param {Object} draft - AI-generated dialogue entry.
- @returns {boolean} Whether the entry has a valid structure.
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
    validFollowUps &&
    isValidEmperorQuestion(draft.emperorQuestion)
  );
};


// ---------------------------------------------------------
// STAGE 1: DETERMINISTIC TOPIC MATCHING
// ---------------------------------------------------------

/**
- Searches the original dialogue database for an exact
- trigger phrase match.
 *
- @param {string} userInput - Normalised visitor message.
- @param {Object} coreData - Original dialogue database.
- @param {Array<Object>} history - Conversation history.
- @returns {Object|null} Matching response or null.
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
- Searches the AI-generated dialogue database for an exact
- trigger phrase match.
 *
- @param {string} userInput - Normalised visitor message.
- @param {Object} aiData - AI-generated dialogue database.
- @param {Array<Object>} history - Conversation history.
- @returns {Object|null} Matching response or null.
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
- Searches the original dialogue database using approximate
- word-stem matching.
 *
- @param {string} userInput - Normalised visitor message.
- @param {Object} coreData - Original dialogue database.
- @param {Array<Object>} history - Conversation history.
- @returns {Object|null} Matching response or null.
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
- Uses AI to determine whether the visitor's question matches
- the intent of an existing core dialogue topic.
 *
- Newly discovered trigger phrases are saved to the core
- dialogue database to improve future matching.
 *
- @param {string} rawMessage - Original visitor message.
- @param {string} transcript - Recent conversation transcript.
- @param {Object} coreData - Original dialogue database.
- @param {Array<Object>} history - Conversation history.
- @returns {Promise<Object|null>} Matching response or null.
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
- Collects all unique trigger phrases from both dialogue databases
- so newly generated entries avoid colliding with them.
 *
- @param {Object} coreData - Original dialogue database.
- @param {Object} aiData - AI-generated dialogue database.
- @returns {Array<string>} Unique trigger phrases.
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
- Generates a new dialogue entry, verifies it and saves it
- to the AI-generated dialogue database.
 *
- @param {string} rawMessage - Original visitor message.
- @param {string} transcript - Recent conversation transcript.
- @param {Array<string>} existingTriggers - Triggers already in use.
- @returns {Promise<Object>} Generated dialogue response.
 */
const generateAndSaveDialogue = async (
  rawMessage,
  transcript,
  existingTriggers = []
) => {
  // Generate a new dialogue entry.
  const {
    data: generatedDraft,
    provider: generatorProvider,
  } = await generateDialogue(rawMessage, transcript, existingTriggers);

  // Reject malformed AI-generated responses.
  if (!isValidDialogueDraft(generatedDraft)) {
    console.warn('[Dialogue Validation] Generated entry was invalid.');

    return null;
  }

  // Strip null emperorQuestion if the AI returned null instead of omitting it.
  if (generatedDraft.emperorQuestion === null) {
    delete generatedDraft.emperorQuestion;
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
- Processes a visitor's message and determines Qin Shi Huang's
- response using the complete dialogue pipeline.
 *
- @param {string} message - Visitor's message.
- @param {Array<Object>} history - Previous conversation messages.
- @param {string|null} pendingQuestion - Topic ID of an unanswered question from Qin Shi Huang.
 *
- @returns {Promise<Object>} The complete dialogue response.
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
  // STAGE 0: EVALUATE ANSWER TO EMPEROR'S QUESTION
  // -------------------------------------------------------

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

  // Return an existing topic match immediately (attaching any Emperor question).
  if (response) {
    console.log(`[CHAT LOG] Response source: ${response.source}`);

    return attachEmperorQuestion(response, history);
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
      pendingQuestion: null,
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

    return attachEmperorQuestion(response, history);
  }

  // -------------------------------------------------------
  // STAGE 3: GENERATE AND VERIFY NEW DIALOGUE
  // -------------------------------------------------------

  const existingTriggers = getAllExistingTriggers(coreData, aiData);

  response = await generateAndSaveDialogue(
    rawMessage,
    transcript,
    existingTriggers
  );

  // If generation or verification fails, use the original
  // fallback response.
  if (!response) {
    return {
      ...coreData.fallback,
      topicId: 'fallback',
      pendingQuestion: null,
      source: 'fallback-rejected-ai',
    };
  }

  console.log(
    `[CHAT LOG] Response source: ${response.source}`
  );

  return attachEmperorQuestion(response, history);
};


// ---------------------------------------------------------
// EXPORTS
// ---------------------------------------------------------

module.exports = {
  getDialogueResponse,
};
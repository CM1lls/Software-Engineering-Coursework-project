/**
 * @file emperorQuestionService.js
 * @description Manages Qin Shi Huang's interactive questions,
 * including attaching unasked challenges and grading visitor answers.
 */

/**
 * Default trust increase awarded for correctly answering an Emperor question.
 * @type {number}
 */
const DEFAULT_QUESTION_PASS_DELTA = 7;

/**
 * Default trust decrease applied for incorrectly answering an Emperor question.
 * @type {number}
 */
const DEFAULT_QUESTION_FAIL_DELTA = -15;

/**
 * Evaluates a visitor's answer when Qin Shi Huang has asked a question.
 * Searches both core and AI-generated dialogue topics.
 *
 * Compares the visitor's response against the question's
 * acceptable keywords and generates the appropriate result.
 *
 * @param {string} userInput - Normalised visitor message.
 * @param {string} pendingQuestionId - Topic ID of the active question.
 * @param {Object} coreData - Original dialogue database.
 * @param {Object} aiData - AI-generated dialogue database.
 * @returns {Object|null} Graded response or null if the topic is not found.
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
      trustDelta: question.successTrustDelta ?? DEFAULT_QUESTION_PASS_DELTA,
      followUpOptions: topic.followUpOptions || [],
      pendingQuestion: null,
      questionPrompt: null,
      questionMandarinPrompt: null,
      source: 'emperor-question-pass',
    };
  }

  return {
    id: `${topic.id}_answer_fail`,
    reply: question.failureReply,
    mandarinReply: question.failureMandarinReply,
    trustDelta: question.failureTrustDelta ?? DEFAULT_QUESTION_FAIL_DELTA,
    followUpOptions: topic.followUpOptions || [],
    pendingQuestion: null,
    questionPrompt: null,
    questionMandarinPrompt: null,
    source: 'emperor-question-fail',
  };
};

/**
 * Attaches Qin Shi Huang's question as separate payload fields so
 * the frontend can display his reaction first, pause, and then
 * reveal the question.
 *
 * Prevents questions from being repeated if they have already
 * appeared in the conversation history.
 *
 * @param {Object} response - Matched dialogue response.
 * @param {Array<Object>} [history=[]] - Previous conversation messages.
 * @returns {Object} Response enriched with question fields where applicable.
 */
const attachEmperorQuestion = (response, history = []) => {
  if (!response || !response.emperorQuestion) {
    return {
      ...response,
      pendingQuestion: null,
      questionPrompt: null,
      questionMandarinPrompt: null,
    };
  }

  const question = response.emperorQuestion;

  if (!question.prompt || !question.mandarinPrompt) {
    return {
      ...response,
      pendingQuestion: null,
      questionPrompt: null,
      questionMandarinPrompt: null,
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
      questionPrompt: null,
      questionMandarinPrompt: null,
    };
  }

  return {
    ...response,
    questionPrompt: question.prompt,
    questionMandarinPrompt: question.mandarinPrompt,
    followUpOptions:
      Array.isArray(question.suggestedAnswers) &&
      question.suggestedAnswers.length > 0
        ? question.suggestedAnswers
        : response.followUpOptions,
    pendingQuestion: response.id,
  };
};

module.exports = {
  evaluateEmperorAnswer,
  attachEmperorQuestion,
};
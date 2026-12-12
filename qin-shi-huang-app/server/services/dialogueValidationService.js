/**
 * @file dialogueValidionService.js
 * @description Validates AI-generated dialogue entries and prevents
 * repetitive responses within recent conversation history.
 */

/**
 * Minimum permitted trust adjustment for generated dialogue.
 * @type {number}
 */
const MIN_TRUST_DELTA = -20;

/**
 * Maximum permitted trust adjustment for generated dialogue.
 * @type {number}
 */
const MAX_TRUST_DELTA = 7;

/**
 * Checks whether a candidate reply was already used in the
 * visitor's last four responses from Qin Shi Huang.
 *
 * @param {string} replyText - Candidate dialogue response.
 * @param {Array<Object>} [history=[]] - Previous conversation messages.
 * @returns {boolean} Whether the reply was recently spoken.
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

/**
 * Validates an optional emperorQuestion object on an AI-generated draft.
 *
 * Checks its prompts, acceptable keywords, suggested answers,
 * success and failure responses, and optional trust adjustments.
 *
 * @param {Object|null|undefined} question - Optional Emperor question object.
 * @returns {boolean} Whether the question object is absent, null, or structurally valid.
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

  const validSuccessDelta =
    question.successTrustDelta === undefined ||
    (Number.isInteger(question.successTrustDelta) &&
      question.successTrustDelta >= MIN_TRUST_DELTA &&
      question.successTrustDelta <= MAX_TRUST_DELTA);

  const validFailureDelta =
    question.failureTrustDelta === undefined ||
    (Number.isInteger(question.failureTrustDelta) &&
      question.failureTrustDelta >= MIN_TRUST_DELTA &&
      question.failureTrustDelta <= MAX_TRUST_DELTA);

  return (
    validPrompt &&
    validMandarinPrompt &&
    validKeywords &&
    validSuggestedAnswers &&
    validSuccessReply &&
    validSuccessMandarinReply &&
    validFailureReply &&
    validFailureMandarinReply &&
    validSuccessDelta &&
    validFailureDelta
  );
};

/**
 * Checks whether an AI-generated dialogue entry has the
 * required structure and acceptable field values.
 *
 * Validates its ID, triggers, bilingual responses, trust adjustment,
 * follow-up options, and optional Emperor question.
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
    draft.trustDelta >= MIN_TRUST_DELTA &&
    draft.trustDelta <= MAX_TRUST_DELTA;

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
    validFollowUps &&
    isValidEmperorQuestion(draft.emperorQuestion)
  );
};

module.exports = {
  wasJustSpoken,
  isValidEmperorQuestion,
  isValidDialogueDraft,
};
/**
 * @file chatController.js
 * @description Validates chat requests, runs the dialogue pipeline and
 * applies trust changes on the backend as the authoritative source.
 */
const { getDialogueResponse } = require('../services/dialogueService');
const { updateTrust, getTrustState, resetTrust } = require('../services/trustService');

/** Processes a visitor message, including an optional answer to an active Emperor question. */
exports.handleChat = async (req, res) => {
  try {
    const { message, history = [], pendingQuestion = null } = req.body;
    if (typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'Empty or invalid message' });
    }
    if (!Array.isArray(history)) {
      return res.status(400).json({ error: 'Invalid conversation history' });
    }
    if (pendingQuestion !== null && typeof pendingQuestion !== 'string') {
      return res.status(400).json({ error: 'Invalid pending question' });
    }

    const dialogue = await getDialogueResponse(message, history, pendingQuestion);
    const trustState = updateTrust(dialogue.trustDelta);
    return res.json({ ...dialogue, ...trustState });
  } catch (error) {
    console.error('[Chat Controller Error]', error);
    return res.status(500).json({ error: 'An error occurred while processing your message.' });
  }
};

/** Returns the current visitor trust state. */
exports.getChatState = (_req, res) => res.json(getTrustState());

/** Resets trust for a new single-visitor museum session. */
exports.resetChatState = (_req, res) => res.json(resetTrust());

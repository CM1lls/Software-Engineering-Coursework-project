/**
 * @file chatController.js
 * @description Validates chat requests, runs the dialogue pipeline and
 * applies trust changes on the backend as the authoritative source.
 */

const { getDialogueResponse } = require('../services/dialogueService');
const { updateTrust, getTrustState, resetTrust } = require('../services/trustService');

/**
 * Processes a visitor's chat message and applies the resulting
 * trust adjustment.
 *
 * Validates the incoming request, retrieves the appropriate
 * dialogue response, and updates the backend trust state.
 * An optional pending Emperor question answer is also passed
 * to the dialogue service.
 *
 * Returns the dialogue response combined with the updated
 * trust state, or an appropriate HTTP error response.
 *
 * @param {import('express').Request} req - Express request containing
 * the visitor's message, conversation history and optional pending question.
 * @param {import('express').Response} res - Express response used to
 * return the dialogue result or an error.
 * @returns {Promise<import('express').Response>} The HTTP response.
 */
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

/**
 * Resets the backend trust state for a new single-visitor
 * museum session.
 *
 * Calls the trust service to restore the initial trust values
 * and returns the resulting state as a JSON response.
 *
 * @param {import('express').Request} _req - Express request
 * (unused by this handler).
 * @param {import('express').Response} res - Express response used
 * to return the reset trust state.
 * @returns {import('express').Response} The HTTP response.
 */
exports.resetChatState = (_req, res) => res.json(resetTrust());

/**
 * @file ChatController.js
 * @description Handles incoming chat requests from the frontend.
 *
 * The controller is responsible for:
 * 1. Validating incoming requests.
 * 2. Passing messages to the dialogue service.
 * 3. Returning dialogue responses to the frontend.
 *
 * Conversation logic and AI processing are handled separately
 * by dialogueService.js.
 */

const {
  getDialogueResponse,
} = require('../services/dialogueService');

const {
  updateTrust,
  getTrustState,
  resetTrust,
} = require('../services/trustService');

/**
 * Processes an incoming chat request and updates the visitor's trust.
 *
 * @param {Object} req - Express request object.
 * @param {Object} res - Express response object.
 * @returns {Promise<void>}
 */
exports.handleChat = async (req, res) => {
  try {
    const { message, history = [] } = req.body;

    // Validate the visitor's message.
    if (
      typeof message !== 'string' ||
      !message.trim()
    ) {
      return res.status(400).json({
        error: 'Empty or invalid message',
      });
    }

    // Validate the conversation history.
    if (!Array.isArray(history)) {
      return res.status(400).json({
        error: 'Invalid conversation history',
      });
    }

    // Retrieve the dialogue response.
    const response = await getDialogueResponse(
      message,
      history
    );

    // Apply the dialogue's trust adjustment on the backend.
    const trustState = updateTrust(
      response.trustDelta
    );

    // Return the dialogue and updated trust information.
    return res.json({
      ...response,
      ...trustState,
    });

  } catch (error) {
    console.error('[Chat Controller Error]', error);

    return res.status(500).json({
      error: 'An error occurred while processing your message.',
    });
  }
};

/**
 * Retrieves the current visitor state when the application starts.
 *
 * @param {Object} req - Express request object.
 * @param {Object} res - Express response object.
 * @returns {void}
 */
exports.getChatState = (req, res) => {
  try {
    const trustState = getTrustState();

    return res.json(trustState);
  } catch (error) {
    console.error('[Chat State Error]', error);

    return res.status(500).json({
      error: 'Unable to retrieve the visitor state.',
    });
  }
};


/**
 * Resets the visitor's state when a new museum experience begins.
 *
 * @param {Object} req - Express request object.
 * @param {Object} res - Express response object.
 * @returns {void}
 */
exports.resetChatState = (req, res) => {
  try {
    const trustState = resetTrust();

    return res.json(trustState);
  } catch (error) {
    console.error('[Chat Reset Error]', error);

    return res.status(500).json({
      error: 'Unable to reset the visitor state.',
    });
  }
};




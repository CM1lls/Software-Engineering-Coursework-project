/**
- @file ChatController.js
- @description Handles incoming chat requests from the frontend.
 *
- The controller is responsible for:
- 1. Validating incoming requests.
- 2. Passing messages to the dialogue service.
- 3. Returning dialogue responses to the frontend.
 *
- Conversation logic and AI processing are handled separately
- by dialogueService.js.
 */

const {
  getDialogueResponse,
} = require('../services/dialogueService');


/**
- Processes an incoming chat request.
 *
- @param {Object} req - Express request object.
- @param {Object} res - Express response object.
- @returns {Promise<void>}
 */
exports.handleChat = async (req, res) => {
  try {
    const { message, history = [], pendingQuestion = null } = req.body;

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

    // Validate pendingQuestion if provided.
    if (
      pendingQuestion !== null &&
      typeof pendingQuestion !== 'string'
    ) {
      return res.status(400).json({
        error: 'Invalid pending question',
      });
    }

    // Request a response from the dialogue service.
    const response = await getDialogueResponse(
      message,
      history,
      pendingQuestion
    );

    // Return the dialogue response to the frontend.
    return res.json(response);

  } catch (error) {
    console.error(
      '[Chat Controller Error]',
      error
    );

    return res.status(500).json({
      error: 'An error occurred while processing your message.',
    });
  }
};
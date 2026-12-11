/**
 * @file chatRoutes.js
 * @description Defines API routes for the chat functionality.
 */

const express = require('express');
const router = express.Router();

const {
  handleChat,
  getChatState,
  resetChatState,
} = require('../controllers/chatController');

// Retrieve the current visitor state.
router.get('/chat/state', getChatState);

// Reset the visitor's chat and trust state for a new experience.
router.post('/chat/reset', resetChatState);

// Process a visitor's message.
router.post('/chat', handleChat);

module.exports = router;
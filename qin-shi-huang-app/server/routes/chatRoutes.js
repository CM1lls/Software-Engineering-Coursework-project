/** @file chatRoutes.js - API routes for visitor chat and session state. */
const express = require('express');
const router = express.Router();
const { handleChat, getChatState, resetChatState } = require('../controllers/chatController');
router.get('/chat/state', getChatState);
router.post('/chat/reset', resetChatState);
router.post('/chat', handleChat);
module.exports = router;

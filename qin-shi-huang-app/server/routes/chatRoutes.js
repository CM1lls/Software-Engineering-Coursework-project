/**
 * @file chatRoutes.js
 * @description Defines API routes for the chat functionality.
 */

const express = require('express');
const router = express.Router();

const { handleChat } = require('../controllers/chatController');

router.post('/chat', handleChat);

module.exports = router;
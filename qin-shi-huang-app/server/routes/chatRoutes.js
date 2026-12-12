/**
 * @file chatRoutes.js
 * @description Defines API routes for visitor chat and trust-state
 * management during a museum session.
 */

const express = require('express');

/**
 * Express router containing the visitor chat and session-state routes.
 *
 * @type {import('express').Router}
 */
const router = express.Router();

const { handleChat, resetChatState } = require('../controllers/chatController');

/**
 * Resets the visitor's trust state for a new museum session.
 *
 * @route POST /chat/reset
 * @handler resetChatState
 */
router.post('/chat/reset', resetChatState);

/**
 * Processes a visitor's chat message.
 *
 * @route POST /chat
 * @handler handleChat
 */
router.post('/chat', handleChat);

module.exports = router;

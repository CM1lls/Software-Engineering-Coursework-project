const express = require('express');
const router = express.Router();
const { handleChat, getStatus } = require('../controllers/chatController');

router.get('/status', getStatus);
router.post('/chat', handleChat);

module.exports = router;
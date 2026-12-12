/**
 * @file server.js
 * @description Configures and starts the Express backend for the
 * Qin Shi Huang museum application.
 *
 * Initialises middleware, registers API routes, provides a basic
 * server health-check endpoint and starts the AI service warmup
 * when the server begins listening.
 */

const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { startAiWarmup } = require('./services/aiService');

const chatRoutes = require('./routes/chatRoutes');

/**
 * Main Express application instance.
 *
 * @type {import('express').Express}
 */
const app = express();

/**
 * Port used by the Express server.
 * Uses the environment variable PORT when available,
 * otherwise defaults to port 5000.
 *
 * @constant {number|string}
 */
const PORT = process.env.PORT || 5000;

/**
 * Configures Express middleware.
 *
 * Enables Cross-Origin Resource Sharing (CORS) and JSON request
 * body parsing for incoming API requests.
 */
app.use(cors());
app.use(express.json());

/**
 * Registers the chat API routes under the /api URL prefix.
 *
 * Routes are defined separately in chatRoutes.js.
 */
app.use('/api', chatRoutes);

/**
 * Provides a basic health-check endpoint.
 *
 * Returns a confirmation message when the backend is accessible.
 *
 * @param {import('express').Request} req - Incoming HTTP request.
 * @param {import('express').Response} res - HTTP response.
 * @returns {void}
 */
app.get('/', (req, res) => {
  res.send('Qin Shi Huang Backend is running!');
});

/**
 * Starts the Express server and initiates the AI service warmup.
 *
 * Logs the server's listening port and triggers the AI warmup
 * process once the server has successfully started.
 */
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  startAiWarmup();
});


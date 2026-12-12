const CHAT_API_URL = 'http://localhost:5000/api/chat';

/**
 * Sends a visitor message to the backend and retrieves the Emperor's response.
 *
 * @param {string} message - The visitor's message.
 * @param {Array<Object>} history - Previous conversation messages.
 * @returns {Promise<Object>} The validated dialogue and updated trust state.
 * @throws {Error} If the request fails or the response is invalid.
 */
export async function sendChatMessage(message, history) {
  const response = await fetch(CHAT_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message,
      history,
    }),
  });

  if (!response.ok) {
    throw new Error(
      `Server responded with status ${response.status}`
    );
  }

  const data = await response.json();

  // Validate the dialogue returned by the backend.
  if (
    typeof data.reply !== 'string' ||
    !data.reply.trim() ||
    typeof data.mandarinReply !== 'string' ||
    !data.mandarinReply.trim()
  ) {
    throw new Error(
      'The server response is missing its English or Mandarin dialogue.'
    );
  }

  // Validate the backend-controlled trust state.
  if (
    !Number.isFinite(data.trustScore) ||
    typeof data.hasMaxTrust !== 'boolean' ||
    typeof data.reachedMaxTrust !== 'boolean' ||
    typeof data.reachedZeroTrust !== 'boolean'
  ) {
    throw new Error(
      'The server response contains an invalid trust state.'
    );
  }

  return data;
}

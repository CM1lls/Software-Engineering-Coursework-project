import { useEffect, useRef, useState } from 'react';

const ENGLISH_CHARACTER_INTERVAL_MS = 22;

/**
 * Manages the character-by-character animation of the Emperor's
 * English translation.
 *
 * Updates the matching chat message as characters are revealed and
 * resolves the returned promise once the complete message is displayed.
 *
 * @param {Function} setMessages - Updates the chat message list.
 * @returns {Object} Animation state and controls.
 */
function useEnglishTyping(setMessages) {
  const [typingMessage, setTypingMessage] = useState(null);
  const typingResolverRef = useRef(null);

  // Animate the English translation character by character.
  useEffect(() => {
    if (!typingMessage) return undefined;

    const characters = Array.from(typingMessage.text);
    let visibleCount = 0;

    const timer = window.setInterval(() => {
      visibleCount = Math.min(visibleCount + 2, characters.length);
      const visibleText = characters.slice(0, visibleCount).join('');

      setMessages((previous) =>
        previous.map((message) =>
          message.id === typingMessage.id
            ? { ...message, text: visibleText }
            : message
        )
      );

      if (visibleCount >= characters.length) {
        window.clearInterval(timer);

        // Ensure the complete English translation is displayed.
        setMessages((previous) =>
          previous.map((message) =>
            message.id === typingMessage.id
              ? { ...message, text: typingMessage.text }
              : message
          )
        );

        setTypingMessage(null);

        // Resolve after React has had an opportunity to render
        // the completed translation.
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            typingResolverRef.current?.();
            typingResolverRef.current = null;
          });
        });
      }
    }, ENGLISH_CHARACTER_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [typingMessage, setMessages]);

  /**
   * Starts the English typing animation and waits for completion.
   *
   * @param {number} messageId - ID of the message to update.
   * @param {string} text - Complete English translation.
   * @returns {Promise<void>} Resolves when the animation finishes.
   */
  const typeMessage = (messageId, text) =>
    new Promise((resolve) => {
      typingResolverRef.current = resolve;

      setTypingMessage({
        id: messageId,
        text,
      });
    });

  return { typeMessage };
}

export default useEnglishTyping;

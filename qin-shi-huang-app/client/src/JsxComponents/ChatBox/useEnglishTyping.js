/**
 * @file useEnglishTyping.js
 * @description Manages the character-by-character animation of the
 * Emperor's English dialogue within the chat interface.
 *
 * Updates the corresponding chat message as characters are revealed
 * and provides a promise-based interface for detecting when the
 * animation has finished.
 */

import { useEffect, useRef, useState } from 'react';

/**
 * Time interval, in milliseconds, between English dialogue
 * character animation updates.
 *
 * @constant {number}
 */
const ENGLISH_CHARACTER_INTERVAL_MS = 22;

/**
 * Custom hook for animating the Emperor's English dialogue.
 *
 * Manages the typing animation, updates the relevant chat message
 * and provides a promise that resolves when the animation completes.
 *
 * @param {Function} setMessages - React state setter for updating
 * the conversation message list.
 *
 * @returns {Object} An object containing the English typing controls.
 * @returns {Function} returns.typeMessage - Starts the typing animation
 * and returns a promise that resolves when it finishes.
 */
function useEnglishTyping(setMessages) {
  /**
   * Stores the message currently being animated.
   *
   * Contains the message ID and its complete English translation.
   */
  const [typingMessage, setTypingMessage] = useState(null);

  /**
   * Stores the promise resolver for the active typing animation.
   *
   * Allows the animation to notify the calling function when the
   * complete translation has been displayed.
   */
  const typingResolverRef = useRef(null);

  /**
   * Controls the character-by-character English translation animation.
   *
   * Reveals the translation incrementally, updates the corresponding
   * chat message and resolves the pending promise once the complete
   * translation has been rendered.
   *
   * Clears the interval when the effect is cleaned up.
   *
   * @returns {Function|undefined} Cleanup function for the animation
   * interval, or undefined when no animation is active.
   */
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

/**
 * @file useChatState.js
 * @description Manages the state and references used by the museum
 * chat interface.
 *
 * Provides conversation messages, visitor input, suggested questions,
 * loading indicators and message references. Also handles automatic
 * scrolling to the latest conversation content.
 */

import { useEffect, useRef, useState } from 'react';

/**
 * Manages the state and references used by the museum chat interface.
 *
 * Initialises the conversation with the Emperor's introductory message
 * and provides the state setters required to manage subsequent messages,
 * suggestions and loading indicators.
 *
 * Also maintains references for message identification and automatic
 * scrolling.
 *
 * @returns {Object} Chat state, state setters and references.
 */
function useChatState() {
  const [input, setInput] = useState('');

  /**
   * Stores the conversation history between the visitor and the Emperor.
   *
   * Each message contains an ID, sender and text.
   */
  const [messages, setMessages] = useState([
    {
    id: 0,
    sender: 'Qin Shi Huang',
    text: 'So, you have come before the First Emperor. I am Qin Shi Huang, ruler of the Qin Dynasty and the man who united the lands beneath Heaven. Speak, and I shall hear your words. But choose them wisely...',
    },
  ]);

  /**
   * Stores the suggested questions displayed to the visitor.
   *
   * These can be updated according to the Emperor's responses.
   */
  const [suggestions, setSuggestions] = useState([
    'Greetings, Your Majesty',
    'How did you conquer China?',
    'When will you die?',
  ]);


  /**
   * Indicates whether the chat system is currently processing a response.
   */
  const [loading, setLoading] = useState(false);

  /**
   * Stores the loading message displayed while the Emperor prepares
   * or translates a response.
   */
  const [loadingMessage, setLoadingMessage] = useState(
    'Qin Shi Huang is considering your words...'
  );

  /**
   * Reference to the end of the chat interface, used for automatic
   * scrolling when conversation content changes.
   */
  const chatEndRef = useRef(null);

  /**
   * Reference used to generate unique identifiers for conversation messages.
   */
  const messageIdRef = useRef(0);

  /**
   * Automatically scrolls the conversation to its newest content
   * whenever messages or the loading state change.
   *
   * @returns {void}
   */
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'end',
    });
  }, [messages, loading]);

  return {
    input,
    setInput,
    messages,
    setMessages,
    suggestions,
    setSuggestions,
    loading,
    setLoading,
    loadingMessage,
    setLoadingMessage,
    chatEndRef,
    messageIdRef,
  };
}

export default useChatState;

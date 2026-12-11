import { useEffect, useRef, useState } from 'react';

/**
 * Manages the state and references used by the museum chat interface.
 *
 * Handles visitor input, conversation messages, suggested questions,
 * loading indicators, message IDs and automatic scrolling.
 *
 * @returns {Object} Chat state, state setters and references.
 */
function useChatState() {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
    id: 0,
    sender: 'Qin Shi Huang',
    text: 'So, you have come before the First Emperor. I am Qin Shi Huang, ruler of the Qin Dynasty and the man who united the lands beneath Heaven. Speak, and I shall hear your words. But choose them wisely...',
    },
  ]);

  const [suggestions, setSuggestions] = useState([
    'Greetings, Your Majesty',
    'How did you conquer China?',
    'When will you die?',
  ]);

  const [loading, setLoading] = useState(false);

  const [loadingMessage, setLoadingMessage] = useState(
    'Qin Shi Huang is considering your words...'
  );

  // References used for scrolling and assigning unique message IDs.
  const chatEndRef = useRef(null);
  const messageIdRef = useRef(0);

  // Keep the newest conversation visible as messages are added.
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

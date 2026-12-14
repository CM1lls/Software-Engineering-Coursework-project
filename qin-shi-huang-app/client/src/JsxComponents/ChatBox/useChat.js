import { useEffect, useRef, useState } from 'react';

const MIN_THINKING_TIME_MS = 850;
const MANDARIN_TO_ENGLISH_PAUSE_MS = 650;
const REPLY_TO_QUESTION_PAUSE_MS = 1400;
const ENGLISH_CHARACTER_INTERVAL_MS = 22;

/**
- Waits for a short, deliberate pause without blocking the browser.
 *
- @param {number} duration - Delay in milliseconds.
- @returns {Promise<void>} Resolves after the delay.
 */
const wait = (duration) =>
  new Promise((resolve) => window.setTimeout(resolve, duration));

/**
- Manages the museum chat's state, API communication and response animations.
 *
- The English response is displayed in the chat after the matching
- Mandarin response has finished appearing in the Emperor Dialogue panel.
 *
- @param {Object} props - Hook configuration.
- @returns {Object} Chat state, actions and scroll reference.
 */
function useChat({
  trustScore,
  setTrustScore,
  setMood,
  setTopicId,
  setImperialDialogue,
  setPortraitState,
  setIsDead,
  isDead,
  hasMaxTrust,
  setHasMaxTrust,
  onMaxTrustAchieved,
}) {
  // Chat interface state.
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [suggestions, setSuggestions] = useState([
    'Greetings, Your Majesty',
    'How did you conquer China?',
    'When will you die?',
  ]);
  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState(
    'Qin Shi Huang is considering your words...'
  );
  const [pendingQuestion, setPendingQuestion] = useState(null);

  // State used to control the English character-by-character animation.
  const [typingMessage, setTypingMessage] = useState(null);

  // References used for scrolling, message IDs and animation completion.
  const chatEndRef = useRef(null);
  const messageIdRef = useRef(0);
  const typingResolverRef = useRef(null);

  // Keep the newest conversation visible as messages are added or typed.
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'end',
    });
  }, [messages, loading]);

  // Animate the English translation after the Mandarin reveal has finished.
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

        setMessages((previous) =>
          previous.map((message) =>
            message.id === typingMessage.id
              ? { ...message, text: typingMessage.text }
              : message
          )
        );

        setTypingMessage(null);

        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            typingResolverRef.current?.();
            typingResolverRef.current = null;
          });
        });
      }
    }, ENGLISH_CHARACTER_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [typingMessage]);

  /**
- Plays a single Mandarin speech + English translation bubble sequence.
   *
- @param {string} mandarinText - Mandarin text for the top dialogue panel.
- @param {string} englishText - English text to type into the chat log.
- @returns {Promise<void>}
   */
  const playEmperorTurn = async (mandarinText, englishText) => {
    setPortraitState('talking');
    setLoadingMessage('The Emperor is speaking...');

    await new Promise((resolve) => {
      setImperialDialogue({
        text: mandarinText,
        status: 'speaking',
        onRevealComplete: () => {
          setPortraitState('idle');
          resolve();
        },
      });
    });

    setLoadingMessage("Translating the Emperor's words...");
    await wait(MANDARIN_TO_ENGLISH_PAUSE_MS);

    const emperorMessage = {
      id: ++messageIdRef.current,
      sender: 'Qin Shi Huang',
      text: '',
    };

    setMessages((previous) => [...previous, emperorMessage]);

    await new Promise((resolve) => {
      typingResolverRef.current = resolve;

      setTypingMessage({
        id: emperorMessage.id,
        text: englishText,
      });
    });
  };

  /**
- Sends a visitor question and coordinates the bilingual response sequence.
   *
- @param {React.FormEvent<HTMLFormElement>} event - Form submission event.
- @returns {Promise<void>}
   */
  const sendMessage = async (event) => {
    event.preventDefault();

    const userText = input.trim();

    if (!userText || loading || isDead) return;

    const userMessage = {
      id: ++messageIdRef.current,
      sender: 'You',
      text: userText,
    };

    const updatedMessages = [...messages, userMessage];

    setMessages(updatedMessages);
    setInput('');
    setLoading(true);
    setLoadingMessage('Qin Shi Huang is considering your words...');
    setPortraitState('thinking');
    setImperialDialogue({ text: '', status: 'thinking' });

    try {
      const request = fetch('http://localhost:5000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userText,
          pendingQuestion,
          history: updatedMessages.map(({ sender, text }) => ({
            sender,
            text,
          })),
        }),
      });

      const [response] = await Promise.all([
        request,
        wait(MIN_THINKING_TIME_MS),
      ]);

      if (!response.ok) {
        throw new Error(`Server responded with status ${response.status}`);
      }

      const data = await response.json();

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

      setMood(data.mood || 'Regal');
      const topic = data.id || data.topicId;
      if (typeof topic === 'string') setTopicId(topic);
      setPendingQuestion(data.pendingQuestion || null);

      // Trust is calculated by the backend, not trusted to client-side arithmetic.
      const updatedTrustScore = Number.isFinite(data.trustScore)
        ? data.trustScore
        : trustScore;
      const reachedMaxTrust = data.reachedMaxTrust === true;

      setTrustScore(updatedTrustScore);
      setHasMaxTrust(data.hasMaxTrust === true);

      // 1. Play the Emperor's primary reaction.
      await playEmperorTurn(data.mandarinReply, data.reply);

      // 2. If the Emperor has a follow-up question, pause briefly before asking it.
      if (
        typeof data.questionPrompt === 'string' &&
        data.questionPrompt.trim() &&
        typeof data.questionMandarinPrompt === 'string' &&
        data.questionMandarinPrompt.trim()
      ) {
        setPortraitState('thinking');
        setLoadingMessage('Qin Shi Huang prepares a test for you...');
        await wait(REPLY_TO_QUESTION_PAUSE_MS);

        await playEmperorTurn(data.questionMandarinPrompt, data.questionPrompt);
      }

      if (reachedMaxTrust) {
        await wait(1200);
        onMaxTrustAchieved?.();
      }

      if (data.reachedZeroTrust === true || updatedTrustScore === 0) {
        await wait(1200);
        console.log('Death sequence triggered');
        setIsDead(true);
        return;
      }

      if (
        Array.isArray(data.followUpOptions) &&
        data.followUpOptions.length > 0
      ) {
        setSuggestions(data.followUpOptions);
      }
    } catch (error) {
      console.error('Unable to complete the Emperor dialogue:', error);

      setPortraitState('idle');
      setImperialDialogue({ text: '', status: 'idle' });

      setMessages((previous) => [
        ...previous,
        {
          id: ++messageIdRef.current,
          sender: 'Error',
          text: 'The Emperor cannot be reached at this moment. Please try again.',
        },
      ]);
    } finally {
      setPortraitState('idle');
      setLoading(false);
      setLoadingMessage('Qin Shi Huang is considering your words...');
    }
  };

  /**
- Places a suggested question into the input field.
   *
- @param {string} question - Suggested visitor question.
   */
  const selectSuggestion = (question) => setInput(question);

  return {
    input,
    setInput,
    messages,
    suggestions,
    loading,
    loadingMessage,
    pendingQuestion,
    chatEndRef,
    sendMessage,
    selectSuggestion,
  };
}

export default useChat;
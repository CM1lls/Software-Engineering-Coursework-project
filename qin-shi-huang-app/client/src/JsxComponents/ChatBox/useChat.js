import { useEffect, useRef, useState } from 'react';

const MIN_THINKING_TIME_MS = 850;
const MANDARIN_TO_ENGLISH_PAUSE_MS = 650;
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
- @param {number} props.trustScore - Current visitor trust score.
- @param {Function} props.setTrustScore - Updates the visitor trust score.
- @param {Function} props.setMood - Updates the Emperor's mood.
- @param {Function} props.setImperialDialogue - Updates the Mandarin dialogue.
- @param {Function} props.setPortraitState - Updates the Emperor's portrait.
- @param {Function} props.setIsDead - Triggers the visitor death sequence.
- @param {boolean} props.isDead - Whether the visitor has been executed.
- @param {boolean} props.hasMaxTrust - Whether maximum trust has been achieved.
- @param {Function} props.setHasMaxTrust - Records the maximum-trust achievement.
- @param {Function} props.onMaxTrustAchieved - Displays the achievement popup.
- @returns {Object} Chat state, actions and scroll reference.
 */
function useChat({
  trustScore,
  setTrustScore,
  setMood,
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

        // Ensure the complete English translation is displayed.
        setMessages((previous) =>
          previous.map((message) =>
            message.id === typingMessage.id
              ? { ...message, text: typingMessage.text }
              : message
          )
        );

        setTypingMessage(null);

        // Resolve only after React has had an opportunity to render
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
  }, [typingMessage]);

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
      // Start the request immediately, while ensuring the visitor sees
      // a brief thinking pause even if the server responds very quickly.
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

      // Update the visitor's relationship with the Emperor.
      setMood(data.mood || 'Regal');
      setPendingQuestion(data.pendingQuestion || null);

      // Calculate the resulting trust score, keeping it between 0 and 100.
      // Once maximum trust is achieved, the score cannot change
      const trustDelta = Number(data.trustDelta ?? 0);

      const safeTrustDelta = Number.isFinite(trustDelta)
        ? trustDelta
        : 0;

      const updatedTrustScore = hasMaxTrust
        ? 100
        : Math.max(0, Math.min(100, trustScore + safeTrustDelta));

      // Record whether this response achieves maximum trust for the first time.
      const reachedMaxTrust = !hasMaxTrust && updatedTrustScore === 100;

      // Only update trust score if it has not already been locked
      if (!hasMaxTrust) {
        setTrustScore(updatedTrustScore);
      }

      // Permanently record the achievement
      if (reachedMaxTrust) {
        setHasMaxTrust(true);
      }

      // Reveal the Mandarin response first, and wait for the panel to
      // report that its character-by-character animation has completed.
      setPortraitState('talking');
      setLoadingMessage('The Emperor is speaking...');

      await new Promise((resolve) => {
        setImperialDialogue({
          text: data.mandarinReply,
          status: 'speaking',

          // Return to neutral once the Mandarin typing animation finishes.
          onRevealComplete: () => {
            setPortraitState('idle');
            resolve();
          },
        });
      });

      // The Emperor has finished speaking; the English translation begins.
      setLoadingMessage("Translating the Emperor's words...");

      await wait(MANDARIN_TO_ENGLISH_PAUSE_MS);

      // Add an empty message first, then let the typing effect fill it in.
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
          text: data.reply,
        });
      });

      // Display the maximum-trust achievement only after the
      // Emperor's complete English response has finished appearing.
      if (reachedMaxTrust) {
        // Allow the visitor a moment to read the completed English translation.
        await wait(1200);

        onMaxTrustAchieved?.();
      }

      // Execute the visitor if the Emperor's trust has reached zero.
      if (updatedTrustScore === 0) {
        // Allow the visitor a moment to read the completed English translation.
        await wait(1200);

        console.log('Death sequence triggered');
        setIsDead(true);
        return;
      }

      // Display any follow-up questions returned by the server.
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

  // Expose only the state and functions required by the ChatBox component.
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
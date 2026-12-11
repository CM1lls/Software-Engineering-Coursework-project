import {useRef} from 'react';

import useChatState from './useChatState';
import useEnglishTyping from './useEnglishTyping';
import { sendChatMessage } from './useChatCommunication';
import useMandarinDialogue from './useMandarinDialogue';

const MIN_THINKING_TIME_MS = 850;
const MANDARIN_TO_ENGLISH_PAUSE_MS = 650;
const ENGLISH_CHARACTER_INTERVAL_MS = 22;

/**
 * Waits for a short, deliberate pause without blocking the browser.
 *
 * @param {number} duration - Delay in milliseconds.
 * @returns {Promise<void>} Resolves after the delay.
 */
const wait = (duration) =>
  new Promise((resolve) => window.setTimeout(resolve, duration));

/**
 * Manages the museum chat's state, API communication and response animations.
 *
 * The English response is displayed in the chat after the matching
 * Mandarin response has finished appearing in the Emperor Dialogue panel.
 *
 * @param {Object} props - Hook configuration.
 * @param {number} props.trustScore - Current visitor trust score.
 * @param {Function} props.setTrustScore - Updates the visitor trust score.
 * @param {Function} props.setImperialDialogue - Updates the Mandarin dialogue.
 * @param {Function} props.setPortraitState - Updates the Emperor's portrait.
 * @param {Function} props.setIsDead - Triggers the visitor death sequence.
 * @param {boolean} props.isDead - Whether the visitor has been executed.
 * @param {boolean} props.hasMaxTrust - Whether maximum trust has been achieved.
 * @param {Function} props.setHasMaxTrust - Records the maximum-trust achievement.
 * @param {Function} props.onMaxTrustAchieved - Displays the achievement popup.
 * @returns {Object} Chat state, actions and scroll reference.
 */
function useChat({
  trustScore,
  setTrustScore,
  setImperialDialogue,
  setPortraitState,
  setIsDead,
  isDead,
  hasMaxTrust,
  setHasMaxTrust,
  onMaxTrustAchieved,
}) {
  // State and references used by the chat interface.
  const {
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
  } = useChatState();

  // Handles the character-by-character English translation.
  const { typeMessage } = useEnglishTyping(setMessages);

  // Handles the reveal of the Mandarin dialogue
  const { revealMandarin } = useMandarinDialogue({
  setImperialDialogue,
  setPortraitState,
  });

  /**
   * Sends a visitor question and coordinates the bilingual response sequence.
   *
   * @param {React.FormEvent<HTMLFormElement>} event - Form submission event.
   * @returns {Promise<void>}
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
      const request = sendChatMessage(
        userText,
        updatedMessages.map(({ sender, text }) => ({
          sender,
          text,
        }))
      );

      const [data] = await Promise.all([
        request,
        wait(MIN_THINKING_TIME_MS),
      ]);

      // Apply the authoritative trust state returned by the backend.
      setTrustScore(data.trustScore);
      setHasMaxTrust(data.hasMaxTrust);

      const reachedMaxTrust = data.reachedMaxTrust;
      
      // Reveal the Mandarin response first, and wait for the panel to
      // report that its character-by-character animation has completed.
      setLoadingMessage('The Emperor is speaking...');

      await revealMandarin(data.mandarinReply);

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

      await typeMessage(emperorMessage.id, data.reply);

      // Display the maximum-trust achievement only after the
      // Emperor's complete English response has finished appearing.
      if (reachedMaxTrust) {
        // Allow the visitor a moment to read the completed English translation.
        await wait(1200);

        onMaxTrustAchieved?.();
      }

      // Execute the visitor if the Emperor's trust has reached zero.
      if (data.reachedZeroTrust) {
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
   * Places a suggested question into the input field.
   *
   * @param {string} question - Suggested visitor question.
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
    chatEndRef,
    sendMessage,
    selectSuggestion,
  };
}

export default useChat;

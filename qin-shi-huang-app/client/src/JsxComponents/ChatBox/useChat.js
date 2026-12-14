/**
 * @file useChat.js
 * @description Main custom hook for managing the Qin Shi Huang museum
 * conversation.
 *
 * Coordinates chat state, backend communication, Mandarin dialogue
 * presentation, English translation animations, trust updates and
 * visitor ending conditions.
 *
 * Delegates individual responsibilities to specialised custom hooks
 * to keep the chat management logic organised.
 */

import { useState } from 'react';
import useChatState from './useChatState';
import useEnglishTyping from './useEnglishTyping';
import { sendChatMessage } from './useChatCommunication';
import useMandarinDialogue from './useMandarinDialogue';

const MIN_THINKING_TIME_MS = 850;
const MANDARIN_TO_ENGLISH_PAUSE_MS = 650;
const REPLY_TO_QUESTION_PAUSE_MS = 1400;
const ENDING_DELAY_MS = 1200;

/**
 * Waits for a short, deliberate pause without blocking the browser.
 *
 * @param {number} duration - Delay in milliseconds.
 * @returns {Promise<void>} Resolves after the delay.
 */
const wait = (duration) =>
  new Promise((resolve) => window.setTimeout(resolve, duration));

/**
 * Manages the complete visitor chat interaction.
 *
 * Coordinates conversation state, backend requests, bilingual
 * dialogue animations, trust changes and achievement conditions.
 *
 * @param {Object} props - Hook configuration.
 * @param {Function} props.setTrustScore - Updates the visitor's trust score.
 * @param {Function} props.setImperialDialogue - Updates the Emperor's Mandarin dialogue.
 * @param {Function} props.setPortraitState - Updates the Emperor's portrait state.
 * @param {Function} props.setIsDead - Triggers the visitor's execution ending.
 * @param {boolean} props.isDead - Indicates whether the visitor has been executed.
 * @param {Function} props.setHasMaxTrust - Updates the maximum-trust achievement state.
 * @param {Function} props.onMaxTrustAchieved - Triggers the maximum-trust achievement popup.
 * @param {Function} props.setTopicId - Updates the current dialogue topic ID used to select the Frame image.
 * 
 * @returns {Object} An object containing chat state, references and interaction handlers.
 * @returns {string} return.input - Current visitor input.
 * @returns {Function} return.setInput - Updates the visitor input.
 * @returns {Array} return.messages - Conversation message history.
 * @returns {Array} return.suggestions - Suggested questions for the visitor.
 * @returns {boolean} return.loading - Indicates whether the Emperor is responding.
 * @returns {string} return.loadingMessage - Current loading message.
 * @returns {string|null} return.pendingQuestion - Unanswered Emperor question, if present.
 * @returns {React.RefObject} return.chatEndRef - Reference used to scroll to the latest message.
 * @returns {Function} return.sendMessage - Handles visitor message submission.
 * @returns {Function} return.selectSuggestion - Places a suggested question into the input.
 */
function useChat({
  setTrustScore,
  setImperialDialogue,
  setPortraitState,
  setIsDead,
  isDead,
  setHasMaxTrust,
  onMaxTrustAchieved,
  setTopicId,
}) {
  // Manage the state and references required by the chat interface.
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

  /**
   * Stores the Emperor's unanswered question, if one exists.
   *
   * This value is passed to the backend with the visitor's next message
   * so that the backend can determine whether the visitor is answering
   * an outstanding question.
   *
   * @type {[Object|null, Function]}
   */
  const [pendingQuestion, setPendingQuestion] = useState(null);

  // Delegate the English translation animation.
  const { typeMessage } = useEnglishTyping(setMessages);

  // Delegate the Mandarin dialogue reveal.
  const { revealMandarin } = useMandarinDialogue({
    setImperialDialogue,
    setPortraitState,
  });

  /**
   * Plays one complete Emperor response.
   *
   * The Mandarin dialogue is revealed first, followed by a short pause
   * and the character-by-character English translation.
   *
   * @param {string} mandarinText - Mandarin dialogue to display.
   * @param {string} englishText - English translation to display.
   * @returns {Promise<void>} Resolves after both animations finish.
   */
  const playEmperorTurn = async (mandarinText, englishText) => {
    setLoadingMessage('The Emperor is speaking...');

    // Wait for the Mandarin dialogue animation to finish.
    await revealMandarin(mandarinText);

    // Allow a brief pause before displaying the translation.
    setLoadingMessage("Translating the Emperor's words...");
    await wait(MANDARIN_TO_ENGLISH_PAUSE_MS);

    // Add an empty message which will be populated by the typing hook.
    const emperorMessage = {
      id: ++messageIdRef.current,
      sender: 'Qin Shi Huang',
      text: '',
    };

    setMessages((previous) => [...previous, emperorMessage]);

    // Wait until the complete English translation has appeared.
    await typeMessage(emperorMessage.id, englishText);
  };

  /**
   * Sends a visitor message and coordinates the complete response sequence.
   *
   * Handles the Emperor's primary response, optional follow-up questions,
   * trust changes, achievement notifications and the zero-trust ending.
   *
   * @param {React.FormEvent<HTMLFormElement>} event - Form submission event.
   * @returns {Promise<void>}
   */
  const sendMessage = async (event) => {
    event.preventDefault();

    const userText = input.trim();

    if (!userText || loading || isDead) return;

    // Add the visitor's message to the conversation.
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
      // Send the request immediately while ensuring a minimum thinking delay.
      const request = sendChatMessage(
        userText,
        updatedMessages.map(({ sender, text }) => ({
          sender,
          text,
        })),
        pendingQuestion
      );

      const [data] = await Promise.all([
        request,
        wait(MIN_THINKING_TIME_MS),
      ]);

      // Update the Frame image to match the conversation topic.
      const topic = data.id || data.topicId;

      if (typeof topic === 'string') {
        setTopicId(topic);
      }

      // Preserve the pending question returned by the backend.
      setPendingQuestion(data.pendingQuestion || null);

      // The backend remains the authoritative source of visitor trust.
      const updatedTrustScore = data.trustScore;

      setTrustScore(updatedTrustScore);
      setHasMaxTrust(data.hasMaxTrust);

      const reachedMaxTrust = data.reachedMaxTrust;

      // 1. Display the Emperor's primary response.
      await playEmperorTurn(data.mandarinReply, data.reply);

      // 2. Display an additional question if the Emperor has generated one.
      if (
        typeof data.questionPrompt === 'string' &&
        data.questionPrompt.trim() &&
        typeof data.questionMandarinPrompt === 'string' &&
        data.questionMandarinPrompt.trim()
      ) {
        setPortraitState('thinking');
        setLoadingMessage('Qin Shi Huang prepares a test for you...');

        await wait(REPLY_TO_QUESTION_PAUSE_MS);

        await playEmperorTurn(
          data.questionMandarinPrompt,
          data.questionPrompt
        );
      }

      // 3. Display the maximum-trust achievement after all dialogue finishes.
      if (reachedMaxTrust) {
        await wait(ENDING_DELAY_MS);
        onMaxTrustAchieved?.();
      }

      // 4. Trigger the execution sequence if trust reaches zero.
      if (data.reachedZeroTrust === true || updatedTrustScore === 0) {
        await wait(ENDING_DELAY_MS);

        console.log('Death sequence triggered');
        setIsDead(true);
        return;
      }

      // 5. Update the suggested questions for the next interaction.
      if (
        Array.isArray(data.followUpOptions) &&
        data.followUpOptions.length > 0
      ) {
        setSuggestions(data.followUpOptions);
      }
    } catch (error) {
      console.error('Unable to complete the Emperor dialogue:', error);

      // Restore the interface if the request or animation fails.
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
      // Restore the normal chat interface after the response sequence.
      setPortraitState('idle');
      setLoading(false);
      setLoadingMessage('Qin Shi Huang is considering your words...');
    }
  };

  /**
   * Places a suggested question into the visitor's input field.
   *
   * @param {string} question - Suggested visitor question.
   */
  const selectSuggestion = (question) => setInput(question);

  /**
   * Exposes the chat state, references and interaction handlers
   * required by the ChatBox component.
   *
   * @returns {Object} The public interface of the useChat hook.
   */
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

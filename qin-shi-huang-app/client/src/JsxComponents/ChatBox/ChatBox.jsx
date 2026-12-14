/**
 * @file ChatBox.jsx
 * @description Main chat interface for the Qin Shi Huang museum experience.
 *
 * Combines the chat messages, visitor input and suggested questions
 * into a single interface. Connects these components to the useChat
 * custom hook, which manages conversation state, backend communication,
 * trust updates and dialogue animations.
 */

import ChatMessages from './ChatMessages';
import ChatInput from './ChatInput';
import ChatSuggestions from './ChatSuggestions';

import useChat from './useChat';

import '../../StyleSheets/ChatBoxStyles/ChatBox.css';
import '../../StyleSheets/ChatBoxStyles/ChatMessages.css';
import '../../StyleSheets/ChatBoxStyles/ChatInput.css';
import '../../StyleSheets/ChatBoxStyles/ChatSuggestions.css';
import '../../StyleSheets/ChatBoxStyles/ChatDecorations.css';

/**
 * Main chat interface component.
 *
 * Connects the visitor-facing chat components to the useChat hook.
 * Passes conversation data and interaction handlers to the relevant
 * child components.
 *
 * @param {Object} props - Component properties.
 * @param {number} props.trustScore - Visitor's current trust score.
 * @param {Function} props.setTrustScore - Updates the visitor's trust score.
 * @param {Function} props.setImperialDialogue - Updates the Emperor's dialogue.
 * @param {Function} props.setPortraitState - Updates the Emperor's portrait state.
 * @param {Function} props.setIsDead - Updates whether the visitor has reached the death ending.
 * @param {boolean} props.isDead - Indicates whether the visitor has reached the death ending.
 * @param {boolean} props.hasMaxTrust - Indicates whether maximum trust has been achieved.
 * @param {Function} props.setHasMaxTrust - Updates the maximum-trust achievement state.
 * @param {Function} props.onMaxTrustAchieved - Callback triggered when maximum trust is achieved.
 * @param {boolean} props.isAchievementOpen - Indicates whether the achievement popup is currently open.
 * @param {Function} props.setTopicId - Updates the current dialogue topic ID used to select the Frame image.
 * @returns {JSX.Element} The complete chat interface.
 */
function ChatBox({
  trustScore,
  setTrustScore,
  setImperialDialogue,
  setPortraitState,
  setIsDead,
  isDead,
  hasMaxTrust,
  setHasMaxTrust,
  onMaxTrustAchieved,
  isAchievementOpen,
  setTopicId,
}) {
  /**
   * Retrieves the conversation state and interaction handlers from
   * the useChat custom hook.
   *
   * Supplies the current visitor state and its update functions so
   * the hook can manage messages, suggestions, API communication
   * and the Emperor's responses.
   */
  const {
    input,
    setInput,
    messages,
    suggestions,
    loading,
    loadingMessage,
    chatEndRef,
    sendMessage,
    selectSuggestion,
  } = useChat({
    trustScore,
    setTrustScore,
    setImperialDialogue,
    setPortraitState,
    setIsDead,
    isDead,
    hasMaxTrust,
    setHasMaxTrust,
    onMaxTrustAchieved,
    setTopicId,
  });

  return (
    <div className="chat-panel">
      <div className="scroll-content">
        <h2 className="chat-heading">❖Message Qin Shi Huang❖</h2>

        <ChatMessages
          messages={messages}
          loading={loading}
          loadingMessage={loadingMessage}
          chatEndRef={chatEndRef}
        />

        <ChatInput
          input={input}
          setInput={setInput}
          sendMessage={sendMessage}
          loading={loading}
          isDead={isDead}
          isAchievementOpen={isAchievementOpen}
        />

        <ChatSuggestions
          suggestions={suggestions}
          onSelectSuggestion={selectSuggestion}
          loading={loading}
          isDead={isDead}
          isAchievementOpen={isAchievementOpen}
        />
      </div>
    </div>
  );
}

export default ChatBox;

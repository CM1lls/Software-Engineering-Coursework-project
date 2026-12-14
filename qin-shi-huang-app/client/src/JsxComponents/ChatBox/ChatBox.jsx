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
 * Chat interface for the museum visitor.
 *
 * Connects the chat UI components to the useChat hook, which manages
 * conversation state, API communication and response animations.
 *
 * @param {Object} props - Component properties.
 * @returns {JSX.Element}
 */
function ChatBox({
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
  isAchievementOpen,
}) {
  // Retrieve the chat state and actions from the custom hook.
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
    setMood,
    setTopicId,
    setImperialDialogue,
    setPortraitState,
    setIsDead,
    isDead,
    hasMaxTrust,
    setHasMaxTrust,
    onMaxTrustAchieved,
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

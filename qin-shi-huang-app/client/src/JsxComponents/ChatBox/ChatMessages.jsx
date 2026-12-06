/**
 * Displays the conversation between the visitor and Qin Shi Huang.
 *
 * Also displays the loading status and provides a reference for
 * automatically scrolling to the latest message.
 *
 * @param {Object} props - Component properties.
 * @param {Array<Object>} props.messages - Conversation messages.
 * @param {boolean} props.loading - Whether the Emperor is responding.
 * @param {string} props.loadingMessage - Current loading status.
 * @param {React.RefObject<HTMLDivElement>} props.chatEndRef - Scroll reference.
 * @returns {JSX.Element}
 */
function ChatMessages({
  messages,
  loading,
  loadingMessage,
  chatEndRef,
}) {
  return (
    <div
      className="chat-messages"
      aria-live="polite"
      aria-relevant="additions text"
    >
      {messages.map((message) => (
        <div
          key={message.id}
          className={`message ${
            message.sender === 'You' ? 'user-message' : 'emperor-message'
          }`}
        >
          <strong>{message.sender}:</strong>
          <p>{message.text}</p>
        </div>
      ))}

      {loading && (
        <p className="thinking" role="status">
          {loadingMessage}
        </p>
      )}

      <div ref={chatEndRef} />
    </div>
  );
}

export default ChatMessages;

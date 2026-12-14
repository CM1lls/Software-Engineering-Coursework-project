/**
 * Displays the visitor's message input and Send button.
 *
 * @param {Object} props - Component properties.
 * @param {string} props.input - Current input value.
 * @param {(value: string) => void} props.setInput - Updates the input.
 * @param {(event: React.FormEvent<HTMLFormElement>) => void} props.sendMessage
 * @param {boolean} props.loading - Whether a response is being generated.
 * @param {boolean} props.isDead - Whether the visitor has been executed.
 * @param {boolean} props.isAchievementOpen - Whether the achievement screen is open. 
* @returns {JSX.Element}
 */
function ChatInput({
  input,
  setInput,
  sendMessage,
  loading,
  isDead,
  isAchievementOpen,
}) {
  return (
    <form className="chat-form" onSubmit={sendMessage}>
      <input
        type="text"
        value={input}
        onChange={(event) => setInput(event.target.value)}
        placeholder="Address the Emperor..."
        disabled={loading || isDead || isAchievementOpen}
        aria-label="Message the Emperor"
      />

      <button
        type="submit"
        disabled={loading || isDead || isAchievementOpen || !input.trim()}
      >
        {loading ? 'Awaiting reply…' : 'Send'}
      </button>
    </form>
  );
}

export default ChatInput;

/**
 * Displays suggested questions that visitors can select.
 *
 * @param {Object} props - Component properties.
 * @param {string[]} props.suggestions - Available suggested questions.
 * @param {(question: string) => void} props.onSelectSuggestion
 * @param {boolean} props.loading - Whether a response is being generated.
 * @param {boolean} props.isDead - Whether the visitor has been executed.
 * @param {boolean} props.isAchievementOpen - Whether the achievement screen is open. 
 * @returns {JSX.Element}
 */
function ChatSuggestions({
  suggestions,
  onSelectSuggestion,
  loading,
  isDead,
  isAchievementOpen,
}) {
  return (
    <div className="suggestions">
      <span>Suggested questions to ask:</span>

      {suggestions.map((question) => (
        <button
          key={question}
          type="button"
          onClick={() => onSelectSuggestion(question)}
          disabled={loading || isDead || isAchievementOpen}
        >
          {question}
        </button>
      ))}
    </div>
  );
}

export default ChatSuggestions;

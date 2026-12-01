import { useState, useEffect, useRef } from 'react';
import './ChatBoxStyles/ChatBox.css';
import './ChatBoxStyles/ChatMessages.css';
import './ChatBoxStyles/ChatInput.css';
import './ChatBoxStyles/ChatSuggestions.css';
import './ChatBoxStyles/ChatDecorations.css';


function ChatBox({ setTrustScore, setMood }) {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);

  const [suggestions, setSuggestions] = useState([
    'Greetings, Your Majesty',
    'How did you conquer China?',
    'When will you die?',
  ]);

  const [loading, setLoading] = useState(false);

  // Reference to the bottom of the chat history.
  const chatEndRef = useRef(null);

  // Automatically scroll down when a new message appears.
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  // Send a message to the backend.
  const sendMessage = async (e) => {
    e.preventDefault();

    if (!input.trim() || loading) return;

    const userText = input;
    const updatedMessages = [
      ...messages,
      { sender: 'You', text: userText }
    ];

    setMessages(updatedMessages);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch('http://localhost:5000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userText,
          history: updatedMessages,
        }),
      });

      if (!response.ok) {
        throw new Error('Server responded with an error');
      }

      const data = await response.json();

      // Add the Emperor's reply.
      setMessages((prev) => [
        ...prev,
        { sender: 'Qin Shi Huang', text: data.reply },
      ]);

      // Update mood and imperial trust.
      setMood(data.mood || 'Regal');

      setTrustScore((prev) =>
        Math.max(0, Math.min(100, prev + (data.trustDelta || 0)))
      );

      // Update suggested questions.
      if (data.followUpOptions?.length > 0) {
        setSuggestions(data.followUpOptions);
      }

    } catch (err) {
      console.error(err);

      setMessages((prev) => [
        ...prev,
        { sender: 'Error', text: 'Failed to reach server.' },
      ]);

    } finally {
      setLoading(false);
    }
  };

  // Put a suggested question into the input box.
  const selectSuggestion = (question) => {
    setInput(question);
  };


return (
  <div className="chat-panel">

    <div className="scroll-content">

      {/* Chat heading */}
      <h2 className="chat-heading">
        ❖Message Qin Shi Huang❖
      </h2>

      {/* Scrollable conversation */}
      <div className="chat-messages">

        {messages.map((msg, index) => (
          <div
            key={index}
            className={`message ${
              msg.sender === 'You'
                ? 'user-message'
                : 'emperor-message'
            }`}
          >
            <strong>{msg.sender}:</strong>
            <p>{msg.text}</p>
          </div>
        ))}

        {loading && (
          <p className="thinking">
            Qin Shi Huang is thinking...
          </p>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Message input and send button */}
      <form className="chat-form" onSubmit={sendMessage}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Address the Emperor..."
          disabled={loading}
        />

        <button type="submit" disabled={loading || !input.trim()}>
          Send
        </button>
      </form>

      {/* Suggested questions */}
      <div className="suggestions">
        <span>Suggested questions to ask:</span>

        {suggestions.map((question, index) => (
          <button
            key={index}
            type="button"
            onClick={() => selectSuggestion(question)}
            disabled={loading}
          >
            {question}
          </button>
        ))}
      </div>

    </div>
  </div>
);

}

export default ChatBox;

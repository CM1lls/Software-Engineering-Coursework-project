import { useEffect, useRef, useState } from 'react';
import '../StyleSheets/ChatBoxStyles/ChatBox.css';
import '../StyleSheets/ChatBoxStyles/ChatMessages.css';
import '../StyleSheets/ChatBoxStyles/ChatInput.css';
import '../StyleSheets/ChatBoxStyles/ChatSuggestions.css';
import '../StyleSheets/ChatBoxStyles/ChatDecorations.css';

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
 * Chat interface for the museum visitor.
 *
 * The English response is displayed in the chat while its matching
 * Mandarin version is revealed in the Emperor Dialogue panel.
 *
 * @param {Object} props - Component properties.
 * @param {(score: number | ((previous: number) => number)) => void} props.setTrustScore
 * @param {(mood: string) => void} props.setMood
 * @param {(dialogue: { text: string, status: string, onRevealComplete?: () => void }) => void} props.setImperialDialogue
 * @returns {JSX.Element}
 */
function ChatBox({
  trustScore,
  setTrustScore,
  setMood,
  setImperialDialogue,
  setPortraitState,
  setIsDead,
  isDead,
}) {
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
  const [typingMessage, setTypingMessage] = useState(null);

  const chatEndRef = useRef(null);
  const messageIdRef = useRef(0);
  const typingResolverRef = useRef(null);

  // Keep the newest conversation visible as messages are added or typed.
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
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
      const request = fetch('http://localhost:5000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userText,
          history: updatedMessages.map(({ sender, text }) => ({ sender, text })),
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
        throw new Error('The server response is missing its English or Mandarin dialogue.');
      }

      // Update the visitor's relationship with the Emperor.
      setMood(data.mood || 'Regal');

      // Calculate the resulting trust score, keeping it between 0 and 100.
      const trustDelta = Number(data.trustDelta ?? 0);

      const safeTrustDelta = Number.isFinite(trustDelta)
        ? trustDelta
        : 0;

      const updatedTrustScore = Math.max(
        0,
        Math.min(100, trustScore + safeTrustDelta)
      );

      console.log('Trust score:', trustScore);
      console.log('Trust change:', data.trustDelta);
      console.log('Updated trust score:', updatedTrustScore);

      setTrustScore(updatedTrustScore);

      // Reveal the Mandarin response first, and wait for the panel to
      // report that its character-by-character animation has completed.
      // Switch to the talking portrait as the Mandarin response begins.
      setPortraitState('talking');
      setLoadingMessage("The Emperor is speaking...");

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



      // Execute the visitor if the Emperor's trust has reached zero.
      if (updatedTrustScore === 0) {
        // Allow the visitor a moment to read the completed English translation.
        await wait(1200);

        console.log('Death sequence triggered');
        setIsDead(true);
        return;
      }


      if (Array.isArray(data.followUpOptions) && data.followUpOptions.length > 0) {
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

  return (
    <div className="chat-panel">
      <div className="scroll-content">
        <h2 className="chat-heading">❖Message Qin Shi Huang❖</h2>

        <div className="chat-messages" aria-live="polite" aria-relevant="additions text">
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

        <form className="chat-form" onSubmit={sendMessage}>
          <input
            type="text"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Address the Emperor..."
            disabled={loading || isDead}
            aria-label="Message the Emperor"
          />
          <button type="submit" disabled={loading || isDead || !input.trim()}>
            {loading ? 'Awaiting reply…' : 'Send'}
          </button>
        </form>

        <div className="suggestions">
          <span>Suggested questions to ask:</span>
          {suggestions.map((question) => (
            <button
              key={question}
              type="button"
              onClick={() => selectSuggestion(question)}
              disabled={loading || isDead}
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

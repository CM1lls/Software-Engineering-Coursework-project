import { useEffect, useRef, useState } from 'react';
import '../StyleSheets/EmperorDialogue.css';

const MANDARIN_CHARACTER_INTERVAL_MS = 48;

/**
 * Displays the Emperor's Mandarin response with a character-by-character reveal.
 *
 * @param {Object} props - Component properties.
 * @param {string} props.text - Mandarin response text.
 * @param {'idle'|'thinking'|'speaking'} props.status - Current dialogue state.
 * @param {() => void} props.onRevealComplete - Called when the text is fully shown.
 * @returns {JSX.Element}
 */
export default function EmperorDialogue({
  text = '',
  status = 'idle',
  onRevealComplete,
}) {
  const [visibleText, setVisibleText] = useState('');
  const onRevealCompleteRef = useRef(onRevealComplete);
  const contentRef = useRef(null);

  // Keep the latest callback without restarting an active reveal.
  onRevealCompleteRef.current = onRevealComplete;

  // Automatically scroll to the latest revealed dialogue.
  useEffect(() => {
    const content = contentRef.current;

    if (content) {
      content.scrollTop = content.scrollHeight;
    }
  }, [visibleText]);

  useEffect(() => {
    if (status !== 'speaking' || !text) {
      setVisibleText('');
      return undefined;
    }

    const characters = Array.from(text);
    let visibleCount = 0;
    setVisibleText('');

    const timer = window.setInterval(() => {
      visibleCount = Math.min(visibleCount + 1, characters.length);
      setVisibleText(characters.slice(0, visibleCount).join(''));

      if (visibleCount >= characters.length) {
        window.clearInterval(timer);
        onRevealCompleteRef.current?.();
      }
    }, MANDARIN_CHARACTER_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [text, status]);

  const isThinking = status === 'thinking';
  const hasText = status === 'speaking' && visibleText.length > 0;

  return (
    <section
      className={`dialogue dialogue--${status}`}
      aria-label="The Emperor's Mandarin dialogue"
    >
      <span className="dialogue-tag">IMPERIAL DECREE</span>
      <h3>Words of the Emperor:</h3>

      <div
        className="dialogue-content"
        ref={contentRef}
        aria-live="polite"
        aria-atomic="true"
      >
        {isThinking ? (
          <p className="dialogue-thinking" role="status">
            朕正在思索……
          </p>
        ) : hasText ? (
          <p className="dialogue-mandarin">{visibleText}</p>
        ) : (
          <p className="dialogue-placeholder">静候圣言</p>
        )}
      </div>

      <span className="dialogue-seal" aria-hidden="true">秦</span>
    </section>
  );
}

/**
 * @file EmperorDialogue.jsx
 * @description Displays Qin Shi Huang's Mandarin dialogue during
 * the museum experience.
 *
 * Handles the character-by-character reveal of the Emperor's
 * responses, automatically scrolls to newly revealed text and
 * notifies the parent component when the dialogue is complete.
 */

import { useEffect, useRef, useState } from 'react';
import '../StyleSheets/EmperorDialogue.css';

/**
 * Time interval, in milliseconds, between each revealed Mandarin character.
 *
 * @constant {number}
 */
const MANDARIN_CHARACTER_INTERVAL_MS = 48;

/**
 * Displays the Emperor's Mandarin response with a character-by-character reveal.
 *
 * Supports three dialogue states: idle, thinking and speaking.
 * Notifies the parent component when the complete response has been revealed.
 *
 * @param {Object} props - Component properties.
 * @param {string} [props.text=''] - Mandarin response text.
 * @param {'idle'|'thinking'|'speaking'} [props.status='idle'] -
 * Current dialogue state.
 * @param {Function} [props.onRevealComplete] - Optional callback
 * executed when the dialogue reveal finishes.
 * @returns {JSX.Element} The Emperor's Mandarin dialogue interface.
 */
export default function EmperorDialogue({
  text = '',
  status = 'idle',
  onRevealComplete,
}) {
  /**
   * Stores the portion of the Mandarin response currently visible
   * to the visitor during the typing animation.
   */
  const [visibleText, setVisibleText] = useState('');

  /**
   * Stores the latest dialogue completion callback.
   *
   * Allows the active typing animation to access the most recent
   * callback without restarting the animation when the callback changes.
   */
  const onRevealCompleteRef = useRef(onRevealComplete);

  /**
   * References the dialogue content container for automatic scrolling.
   */
  const contentRef = useRef(null);

  /**
   * Keeps the callback reference synchronised with the latest prop
   * without restarting an active dialogue reveal.
   */
  onRevealCompleteRef.current = onRevealComplete;

  /**
   * Automatically scrolls the dialogue container to its latest content
   * whenever the visible Mandarin text changes.
   *
   * @returns {void}
   */
  useEffect(() => {
    const content = contentRef.current;

    if (content) {
      content.scrollTop = content.scrollHeight;
    }
  }, [visibleText]);

  /**
   * Controls the character-by-character Mandarin dialogue animation.
   *
   * Starts revealing the response when the dialogue status is speaking.
   * Resets the visible text when the dialogue is inactive or thinking.
   *
   * Calls the completion callback once all characters have been revealed
   * and clears the interval during effect cleanup.
   *
   * @returns {Function|undefined} Cleanup function that clears the
   * animation interval, or undefined when no animation is active.
   */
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

  /**
   * Determines whether the Emperor is currently displaying the
   * thinking indicator.
   *
   * @type {boolean}
   */
  const isThinking = status === 'thinking';

  /**
   * Determines whether there is Mandarin dialogue currently visible.
   *
   * @type {boolean}
   */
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


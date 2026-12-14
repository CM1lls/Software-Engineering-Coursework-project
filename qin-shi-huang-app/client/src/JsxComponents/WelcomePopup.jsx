
/**
 * @file WelcomePopup.jsx
 * @description Displays an introductory guide when the visitor
 * first enters Qin Shi Huang's palace.
 *
 * Explains the chatbox, Emperor's portrait, Mandarin dialogue,
 * trust system and responsive framed artwork.
 */

import '../StyleSheets/WelcomePopup.css';

/**
 * Displays the welcome popup.
 *
 * @param {Object} props - Component properties.
 * @param {Function} props.onClose - Callback used to dismiss the popup.
 * @returns {JSX.Element} The welcome popup.
 */
export default function WelcomePopup({ onClose }) {
  return (
    <div className="welcome-overlay">
      <div
        className="welcome-popup"
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-title"
      >
        <h2 id="welcome-title">
          WELCOME TO THE EMPEROR'S PALACE
        </h2>

        <p className="welcome-subtitle">
          AN AUDIENCE WITH QIN SHI HUANG
        </p>

        <div className="welcome-divider"></div>

        <div className="welcome-section">
          <h3>1. Speak with the Emperor</h3>
          <p>
            Use the chatbox to ask Qin Shi Huang questions
            about his life, reign and achievements. You can
            also choose from suggested questions.
          </p>
        </div>

        <div className="welcome-section">
          <h3>2. Watch and listen</h3>
          <p>
            The Emperor's portrait changes expression as he
            thinks and responds. His words first appear in
            Mandarin before their English translation appears
            in the chatbox.
          </p>
        </div>

        <div className="welcome-section">
          <h3>3. Earn the Emperor's trust</h3>
          <p>
            Your responses influence the Emperor's trust
            in you. Be mindful of your words, as your
            decisions can affect how your audience ends.
          </p>
        </div>

        <div className="welcome-section">
          <h3>4. Discover the imperial world</h3>
          <p>
            The framed artwork changes to reflect the topics
            discussed, bringing aspects of the Emperor's
            life and reign into view.
          </p>
        </div>

        <div className="welcome-divider"></div>

        <p className="welcome-closing">
          Your audience awaits, visitor.
        </p>

        <button
          className="welcome-button"
          onClick={onClose}
        >
          BEGIN EXPERIENCE
        </button>
      </div>
    </div>
  );
}

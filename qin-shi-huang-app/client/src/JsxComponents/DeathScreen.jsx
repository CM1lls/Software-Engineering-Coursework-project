/**
 * @file DeathScreen.jsx
 * @description Displays the visitor's execution ending when their
 * trust with Qin Shi Huang reaches zero.
 *
 * Presents a full-screen death message as the final stage of the
 * visitor's museum experience.
 */

import '../StyleSheets/DeathScreen.css';

/**
 * Displays the visitor's execution ending.
 *
 * Renders a full-screen message when the death sequence is activated.
 * Returns null when the sequence is inactive.
 *
 * @param {Object} props - Component properties.
 * @param {boolean} props.active - Determines whether the death screen
 * should be displayed.
 * @returns {JSX.Element|null} The death screen, or null if inactive.
 */
export default function DeathScreen({ active }) {
  if (!active) return null;

  return (
    <div
      className="death-screen active"
      role="alert"
      aria-live="assertive"
    >
      <div className="death-message">
        <h1>YOUR FATE IS SEALED</h1>

        <p>
          Your insolence has angered the Emperor.
          By imperial command, you have been executed.
        </p>

        <div className="death-divider"></div>

        <span>THE REIGN OF QIN SHI HUANG</span>
      </div>
    </div>
  );
}
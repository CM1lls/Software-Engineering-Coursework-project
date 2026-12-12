/**
 * @file AchievementScreen.jsx
 * @description Displays the visitor's maximum-trust achievement.
 *
 * Presents an imperial congratulatory popup when the visitor earns
 * Qin Shi Huang's complete trust. Displays the awarded title and
 * allows the visitor to continue their audience with the Emperor.
 */

import '../StyleSheets/AchievementScreen.css';

/**
 * Displays the maximum-trust achievement popup.
 *
 * Renders an imperial congratulatory message and the visitor's
 * awarded title when the achievement is active. Returns null
 * when the achievement has not been unlocked.
 *
 * @param {Object} props - Component properties.
 * @param {boolean} props.active - Determines whether the achievement
 * popup should be displayed.
 * @param {Function} props.onContinue - Callback executed when the
 * visitor dismisses the achievement popup.
 * @returns {JSX.Element|null} The achievement popup, or null if inactive.
 */
export default function AchievementScreen({ active, onContinue }) {
  if (!active) return null;

  return (
    <div
      className="achievement-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="achievement-title"
    >
      <div className="achievement-panel">

        <div className="achievement-emblem">
          <span>✦</span>
          <span className="achievement-crown">♛</span>
          <span>✦</span>
        </div>

        <span className="achievement-subtitle">
          AN HONOUR BESTOWED BY THE FIRST EMPEROR
        </span>

        <h1 id="achievement-title">
          IMPERIAL FAVOUR
        </h1>

        <div className="achievement-divider"></div>

        <h2>
          You have earned my utmost trust!
        </h2>

        <p>
          You have proven yourself worthy of my confidence.
          Few have earned such favour, and fewer still
          shall receive it.
        </p>

        <div className="achievement-title">
          IMPERIAL CONFIDANT
        </div>

        <div className="achievement-trust">
          <span>IMPERIAL TRUST</span>
          <strong>100 / 100</strong>
        </div>

        <button
          className="achievement-button"
          onClick={onContinue}
          type="button"
        >
          Continue Your Audience
        </button>

      </div>
    </div>
  );
}

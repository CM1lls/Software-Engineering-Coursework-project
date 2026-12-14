/**
 * @file IntroScreen.jsx
 * @description Displays the introductory title screen for the
 * Qin Shi Huang museum experience.
 *
 * Uses a palace background image, displays the experience title
 * and provides an entry button that allows visitors to begin
 * the interaction.
 */

import '../StyleSheets/IntroScreen.css';
import Palace from '../assets/Palace.png';

/**
 * Renders the introductory screen for the museum experience.
 *
 * Displays the palace background, experience title and entry button.
 * Calls the supplied callback when the visitor chooses to enter.
 *
 * @param {Object} props - Component properties.
 * @param {Function} props.onEnter - Callback executed when the visitor clicks the enter button.
 * @param {Boolean} props.showServerError - Determines whether to display the server error
 * @returns {JSX.Element} The introductory title screen.
 */
export default function IntroScreen({ onEnter, showServerError }) {
  return (
    <div
      className="intro-screen"

      // Set the palace image as the background.
      style={{
        backgroundImage: `
          linear-gradient(
            rgba(16, 14, 11, 0.35),
            rgba(16, 14, 11, 0.65)
          ),
          url(${Palace})
        `
      }}
    >

      {/* Title and Enter button */}
      <div className="intro-content">

        {/* Main title */}
        <h1>QIN SHI HUANG'S THRONE ROOM</h1>

        {/* Decorative gold divider */}
        <div className="intro-decoration"></div>

        {/* Button to enter the main application */}
        <button
          className="enter-button"
          onClick={onEnter}
        >
          ENTER
        </button>
        {showServerError && (
        <p className="server-error">
          The Emperor is not accepting visitors at this time.
          Please try again later.
        </p>
      )}

      </div>

    </div>
  );
}

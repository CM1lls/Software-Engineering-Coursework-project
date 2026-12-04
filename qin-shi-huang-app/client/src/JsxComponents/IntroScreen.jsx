import '../StyleSheets/IntroScreen.css';
import Palace from '../assets/Palace.png';

// Display the introductory title screen.
export default function IntroScreen({ onEnter }) {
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

      </div>

    </div>
  );
}

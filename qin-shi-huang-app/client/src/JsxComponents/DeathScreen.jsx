import '../StyleSheets/DeathScreen.css';

/**
 * Displays the visitor's execution sequence when the Emperor's
 * trust reaches zero.
 *
 * The component displays a red flash, fades the screen to black,
 * and subsequently reveals the final death message.
 *
 * @param {Object} props - Component properties.
 * @param {boolean} props.active - Whether the death sequence is active.
 * @returns {JSX.Element|null}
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
import './IntroScreen.css';

export default function IntroScreen({ onEnter }) {
  return (
    <div className="intro-screen">

      <div className="intro-content">

        <h1>QIN SHI HUANG'S PALACE</h1>

        <div className="intro-decoration"></div>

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

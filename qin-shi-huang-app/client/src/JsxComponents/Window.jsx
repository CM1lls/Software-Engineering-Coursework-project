import WindowImage from '../assets/WindowImage.png';
import './Window.css';

export default function Window() {
  return (
    <div className="background-window">
      <img
        src={WindowImage}
        alt="Window for background events"
      />
    </div>
  );
}

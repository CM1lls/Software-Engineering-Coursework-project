import Neutral from '../assets/Neutral.png';
import '../StyleSheets/Portrait.css';

export default function Portrait() {
  return (
    <div className="emperor-image">
      <img
        src={Neutral}
        alt="Portrait of Qin Shi Huang"
      />
    </div>
  );
}

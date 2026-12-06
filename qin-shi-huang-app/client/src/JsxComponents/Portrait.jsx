import Neutral from '../assets/Neutral.png';
import Thinking from '../assets/Thinking.png';
import Talking from '../assets/Talking.png';
import Pleased from '../assets/Pleased.png';
import Angry from '../assets/Angry.png';

import '../StyleSheets/Portrait.css';

/**
 * Displays Qin Shi Huang's portrait according to his current
 * emotional or conversational state.
 *
 * @param {Object} props - Component properties.
 * @param {'neutral'|'pleased'|'angry'|'thinking'|'talking'} props.state -
 * The Emperor's current portrait expression.
 * @returns {JSX.Element}
 */
export default function Portrait({ state = 'neutral' }) {

  // Select the appropriate portrait image.
  const portraits = {
    neutral: Neutral,
    pleased: Pleased,
    angry: Angry,
    thinking: Thinking,
    talking: Talking,
  };

  const portraitImage = portraits[state] || Neutral;

  return (
    <div className="emperor-image">
      <img
        src={portraitImage}
        alt="Portrait of Qin Shi Huang"
      />
    </div>
  );
}
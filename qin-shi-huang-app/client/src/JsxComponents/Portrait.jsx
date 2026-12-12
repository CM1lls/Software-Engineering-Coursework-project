/**
 * @file Portrait.jsx
 * @description Displays the portrait of Qin Shi Huang during the
 * museum experience.
 *
 * Selects the appropriate portrait image based on the Emperor's
 * current emotional or conversational state, including neutral,
 * pleased, angry, thinking and talking expressions.
 */

import Neutral from '../assets/Neutral.png';
import Thinking from '../assets/Thinking.png';
import Talking from '../assets/Talking.png';
import Pleased from '../assets/Pleased.png';
import Angry from '../assets/Angry.png';

import '../StyleSheets/Portrait.css';

/**
 * Renders Qin Shi Huang's portrait according to his current state.
 *
 * Selects the corresponding image asset based on the supplied state.
 * Defaults to the neutral portrait if no state is provided or an
 * unrecognised state is received.
 *
 * @param {Object} props - Component properties.
 * @param {'neutral'|'pleased'|'angry'|'thinking'|'talking'} [props.state='neutral']
 * - The Emperor's current portrait expression.
 * @returns {JSX.Element} The Emperor's portrait image.
 */
export default function Portrait({ state = 'neutral' }) {

  /**
   * Maps each supported portrait state to its corresponding image asset.
   *
   * @type {Object<string, string>}
   */
  const portraits = {
    neutral: Neutral,
    pleased: Pleased,
    angry: Angry,
    thinking: Thinking,
    talking: Talking,
  };

  /**
   * Retrieves the portrait image matching the current state.
   * Falls back to the neutral portrait if the state is unrecognised.
   *
   * @type {string}
   */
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
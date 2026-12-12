/**
 * @file Frame.jsx
 * @description Provides the decorative frame used within the
 * Qin Shi Huang museum interface.
 *
 * Imports and displays the frame image asset, providing a visual
 * element for the museum's presentation layout.
 */

import FrameImage from '../assets/FrameImage.png';
import '../StyleSheets/Frame.css';

/**
 * Renders the decorative frame used in the museum interface.
 *
 * Displays the imported frame image with alternative text
 * for accessibility.
 *
 * @returns {JSX.Element} The decorative frame element.
 */
export default function Frame() {
  return (
    <div className="frame">
      <img
        src={FrameImage}
        alt="Frame to display images"
      />
    </div>
  );
}

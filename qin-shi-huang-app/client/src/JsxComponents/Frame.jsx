import { useEffect, useState } from "react";
import FrameImage from "../assets/FrameImage.png";
import "../StyleSheets/Frame.css";

/**
 * Displays an image inside a decorative frame.
 * New images fade in over the previous image when the source changes.
 *
 * @param {Object} props
 * @param {string} props.src - Image to display inside the frame.
 * @param {string} props.alt - Alternative text describing the image.
 * @returns {JSX.Element} The framed image component.
 */
export default function Frame({ src, alt }) {
  const [displayedSrc, setDisplayedSrc] = useState(src);
  const [incomingSrc, setIncomingSrc] = useState(null);
  const [incomingVisible, setIncomingVisible] = useState(false);

  // Prepare a new image whenever the selected topic changes.
  useEffect(() => {
    if (!src) {
      setDisplayedSrc(null);
      setIncomingSrc(null);
      setIncomingVisible(false);
      return;
    }

    if (src !== displayedSrc) {
      setIncomingSrc(src);
      setIncomingVisible(false);
    }
  }, [src, displayedSrc]);

  /**
   * Makes the incoming image visible once it has loaded.
   */
  const handleImageLoad = () => {
    setIncomingVisible(true);
  };

  /**
   * Replaces the previous image after the fade transition finishes.
   *
   * @param {React.TransitionEvent} event - CSS transition event.
   */
  const handleTransitionEnd = (event) => {
    if (event.propertyName !== "opacity") return;

    setDisplayedSrc(incomingSrc);
    setIncomingSrc(null);
    setIncomingVisible(false);
  };

  return (
    <div className="frame">
      <div className="frame-inner">
        <img className="frame-border" src={FrameImage} alt="" />

        {displayedSrc && (
          <img
            className="frame-content"
            src={displayedSrc}
            alt={alt}
          />
        )}

        {incomingSrc && (
          <img
            className={`frame-content frame-incoming ${
              incomingVisible ? "visible" : ""
            }`}
            src={incomingSrc}
            alt={alt}
            onLoad={handleImageLoad}
            onTransitionEnd={handleTransitionEnd}
          />
        )}
      </div>
    </div>
  );
}

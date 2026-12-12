/**
 * @file TrustStatus.jsx
 * @description Displays the visitor's current imperial trust score.
 *
 * Presents a trust percentage and a visual progress bar whose colour
 * changes according to the visitor's trust level. Displays a special
 * imperial seal when maximum trust has been achieved.
 */

import '../StyleSheets/TrustStatus.css';

/**
 * Displays the visitor's imperial trust status.
 *
 * Calculates the appropriate trust bar colour, ensures the displayed
 * trust score remains within the valid 0–100 range and displays the
 * maximum-trust imperial seal when applicable.
 *
 * @param {Object} props - Component properties.
 * @param {number} props.trustScore - The visitor's current trust score.
 * @param {boolean} props.hasMaxTrust - Indicates whether maximum trust
 * has been achieved.
 * @returns {JSX.Element} The imperial trust status interface.
 */
function TrustStatus({ trustScore, hasMaxTrust }) {

  /**
   * Determines the trust bar colour based on the visitor's trust score.
   *
   * @returns {string} The hexadecimal colour corresponding to the
   * current trust level.
   */
  const getTrustColour = () => {
    if (trustScore <= 25) return '#a83232';
    if (trustScore <= 50) return '#c47b32';
    if (trustScore <= 75) return '#35b546';
    return '#477a45';
  };

  /**
   * Clamps the visitor's trust score between 0 and 100 to prevent
   * invalid percentages or progress bar widths.
   *
   * @type {number}
   */
  const safeTrust = Math.max(0, Math.min(100, trustScore));

  return (
    <div className={`trust-status ${hasMaxTrust ? 'maximum-trust' : ''}`}>

      {/* Imperial trust */}
      <div className="trust-display">

        <div className="trust-label">
          <strong>Imperial Trust</strong>

          <div className="trust-score">

            <span>{safeTrust}/100</span>

            {/* Imperial seal appears at maximum trust */}
            {hasMaxTrust && (
              <div
                className="imperial-seal"
                title="Imperial Confidant — You have earned the Emperor's complete favour."
                aria-label="Imperial Confidant: maximum trust achieved"
                role="img"
              >
                <span>印</span>
              </div>
            )}

          </div>
        </div>

        <div className="trust-bar">
          <div
            className="trust-fill"
            style={{
              width: `${safeTrust}%`,
              backgroundColor: hasMaxTrust ? '#e5bd65' : getTrustColour()
            }}
          />
        </div>

      </div>

    </div>
  );
}

export default TrustStatus;

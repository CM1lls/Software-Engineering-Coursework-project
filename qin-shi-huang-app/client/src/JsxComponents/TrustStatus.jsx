
import '../StyleSheets/TrustStatus.css';

function TrustStatus({ trustScore, mood, hasMaxTrust }) {

  // Determine trust bar colour
  const getTrustColour = () => {
    if (trustScore <= 25) return '#a83232';
    if (trustScore <= 50) return '#c47b32';
    if (trustScore <= 75) return '#35b546';
    return '#477a45';
  };

  // Keep the displayed percentage within valid limits
  const safeTrust = Math.max(0, Math.min(100, trustScore));

  return (
    <div className={`trust-status ${hasMaxTrust ? 'maximum-trust' : ''}`}>

      {/* Current mood */}
      <div className="mood-display">
        <strong>Mood:</strong> {mood}
      </div>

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

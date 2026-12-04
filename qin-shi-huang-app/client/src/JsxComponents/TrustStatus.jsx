
import '../StyleSheets/TrustStatus.css';

function TrustStatus({ trustScore, mood }) {

  // Determine trust bar colour
  const getTrustColour = () => {
    if (trustScore <= 25) return '#a83232'; // Red
    if (trustScore <= 50) return '#c47b32'; // Orange
    if (trustScore <= 75) return '#35b546'; // Green
    return '#477a45'; // Darker Green
  };

  // Keep the displayed percentage within valid limits
  const safeTrust = Math.max(0, Math.min(100, trustScore));

  return (
    <div className="trust-status">

      {/* Current mood */}
      <div className="mood-display">
        <strong>Mood:</strong> {mood}
      </div>

      {/* Imperial trust */}
      <div className="trust-display">

        <div className="trust-label">
          <strong>Imperial Trust</strong>
          <span>{safeTrust}/100</span>
        </div>

        <div className="trust-bar">
          <div
            className="trust-fill"
            style={{
              width: `${safeTrust}%`,
              backgroundColor: getTrustColour()
            }}
          />
        </div>

      </div>

    </div>
  );
}

export default TrustStatus;

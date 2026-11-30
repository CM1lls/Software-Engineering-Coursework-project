function TrustStatus({ trustScore, mood }) {

  return (
    <div>
      <strong>Mood:</strong> {mood} |
      <strong> Imperial Trust:</strong> {trustScore}/100
    </div>
  );
}

export default TrustStatus;
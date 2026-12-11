
const INITIAL_TRUST_SCORE = 50;

let trustScore = INITIAL_TRUST_SCORE;
let hasMaxTrust = false;

/**
 * Applies a dialogue's trust adjustment.
 *
 * @param {number} trustDelta - Trust adjustment from the dialogue.
 * @returns {Object} Updated trust state and achievement flags.
 */
const updateTrust = (trustDelta) => {
  const previousScore = trustScore;

  const safeDelta = Number.isFinite(trustDelta)
    ? trustDelta
    : 0;

  if (!hasMaxTrust) {
    trustScore = Math.max(
      0,
      Math.min(100, trustScore + safeDelta)
    );
  }

  const reachedMaxTrust =
    !hasMaxTrust && trustScore === 100;

  if (reachedMaxTrust) {
    hasMaxTrust = true;
  }

  return {
    trustScore,
    hasMaxTrust,
    reachedMaxTrust,
    reachedZeroTrust:
      previousScore > 0 && trustScore === 0,
  };
};

/**
 * Retrieves the current visitor trust state.
 *
 * @returns {Object} Current trust score and achievement status.
 */
const getTrustState = () => ({
  trustScore,
  hasMaxTrust,
  reachedZeroTrust: trustScore === 0,
});

/**
 * Resets the visitor's trust state for a new experience.
 *
 * @returns {Object} The reset trust state.
 */
const resetTrust = () => {
  trustScore = INITIAL_TRUST_SCORE;
  hasMaxTrust = false;

  return getTrustState();
};

module.exports = {
  updateTrust,
  getTrustState,
  resetTrust,
};

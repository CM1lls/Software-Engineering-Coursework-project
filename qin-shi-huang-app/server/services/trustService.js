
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

module.exports = {
  updateTrust,
};

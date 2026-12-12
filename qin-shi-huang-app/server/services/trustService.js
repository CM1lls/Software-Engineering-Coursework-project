/**
 * @file trustService.js
 * @description Manages the visitor's trust score, including trust
 * adjustments, maximum-trust achievements, and trust-state resets.
 */

/**
 * The default trust score assigned when a new experience begins.
 * @type {number}
 */
const INITIAL_TRUST_SCORE = 50;

/**
 * The visitor's current trust score, ranging from 0 to 100.
 * @type {number}
 */
let trustScore = INITIAL_TRUST_SCORE;

/**
 * Tracks whether the visitor has achieved maximum imperial trust.
 * @type {boolean}
 */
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

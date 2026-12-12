/**
 * @file useMandarinDialogue.js
 * @description Manages the presentation and completion of the
 * Emperor's Mandarin dialogue.
 *
 * Coordinates the Emperor's portrait state with the Mandarin
 * dialogue component and provides a promise-based interface
 * for waiting until the dialogue reveal has finished.
 */

/**
 * Manages the Emperor's Mandarin dialogue reveal sequence.
 *
 * Coordinates the portrait state with the Mandarin dialogue panel
 * and waits for the character-by-character reveal to finish.
 *
 * @param {Object} props - Hook configuration.
 * @param {Function} props.setImperialDialogue - Updates the Mandarin dialogue.
 * @param {Function} props.setPortraitState - Updates the Emperor's portrait.
 * @returns {Object} Mandarin dialogue controls.
 */
function useMandarinDialogue({
  setImperialDialogue,
  setPortraitState,
}) {
  /**
   * Displays Mandarin dialogue and waits for its reveal to finish.
   *
   * @param {string} text - Mandarin dialogue to display.
   * @returns {Promise<void>} Resolves when the reveal is complete.
   */
  const revealMandarin = (text) =>
    new Promise((resolve) => {
      setPortraitState('talking');

      setImperialDialogue({
        text,
        status: 'speaking',

        /**
         * Handles completion of the Mandarin dialogue reveal.
         *
         * Returns the Emperor's portrait to its idle state and resolves
         * the promise returned by revealMandarin().
         */
        onRevealComplete: () => {
          setPortraitState('idle');
          resolve();
        },
      });
    });

  return { revealMandarin };
}

export default useMandarinDialogue;

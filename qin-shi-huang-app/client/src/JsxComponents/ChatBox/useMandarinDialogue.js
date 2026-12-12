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

        // Return the portrait to idle after the Mandarin reveal.
        onRevealComplete: () => {
          setPortraitState('idle');
          resolve();
        },
      });
    });

  return { revealMandarin };
}

export default useMandarinDialogue;

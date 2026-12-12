/**
 * @file TransitionScreen.jsx
 * @description Provides the transition overlay used when moving
 * between screens in the Qin Shi Huang museum experience.
 *
 * Controls the visibility of the transition overlay through an
 * active property, allowing CSS animations to handle the visual
 * transition effect.
 */

import '../StyleSheets/TransitionScreen.css';

/**
 * Renders the screen transition overlay.
 *
 * Applies the active CSS class when a transition is taking place,
 * allowing the associated stylesheet to control its animation.
 *
 * @param {Object} props - Component properties.
 * @param {boolean} props.active - Determines whether the transition
 * overlay should be active.
 * @returns {JSX.Element} The transition overlay element.
 */
export default function TransitionScreen({ active }) {
  return (
    <div
      className={`transition-overlay ${active ? 'active' : ''}`}
    />
  );
}
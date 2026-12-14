/**
 * @file frameImages.js
 * @description Defines the images displayed by the Frame component
 * during the Qin Shi Huang museum experience.
 *
 * Maps dialogue topic IDs to their corresponding historical images
 * and alternative text, with a default imperial palace image.
 */

import wall from "../assets/frames/wall.jpg";
import army from "../assets/frames/army.jpg";
import terracotta from "../assets/frames/terracotta.jpg";
import palace from '../assets/frames/palace.jpg';
import unifi from '../assets/frames/unification.png';
import standardiz from '../assets/frames/money.jpg';
import assassin from '../assets/frames/assassination.png';
import xingyang from '../assets/frames/xingyang.jpg';
import roads from '../assets/frames/roads.jpg';

/**
 * Maps dialogue topic IDs to their corresponding historical images.
 *
 * Each entry contains:
 * - src: The imported image asset.
 * - alt: Alternative text describing the image for accessibility.
 *
 * Used by the Frame component to display images relevant to
 * the current conversation topic.
 *
 * @type {Object.<string, {src: string, alt: string}>}
 */
export const FRAMES = {
    great_wall: {src: wall, alt: "The Great Wall of China"},
    northern_campaigns: {src: wall, alt: "The Great Wall of China"},
    terracotta_army: {src: terracotta, alt: "Terracotta Army warriors"},
    military_army: {src: army, alt: "Terracotta Army warriors"},
    standardization: {src: standardiz, alt: "Standardization of weights and money"},
    unification: {src: unifi, alt: "Unification of China"},
    assassination: {src: assassin, alt: "Attempted assassination"},
    capital_xianyang: {src: xingyang, alt: "The Capital City"},
    roads_canals: {src: roads, alt: "Infrastructure"},
};

/**
 * Provides the default imperial palace image when no specific
 * dialogue topic image is available.
 *
 * @type {{src: string, alt: string}}
 */
export const DEFAULT_FRAME = {
    src: palace,
    alt: "The imperial palace"
};

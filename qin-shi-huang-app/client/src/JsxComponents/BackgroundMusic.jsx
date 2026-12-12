/**
 * @file BackgroundMusic.jsx
 * @description Manages background music for the Qin Shi Huang museum
 * experience.
 *
 * Provides looping imperial ambience, volume control and a mute
 * toggle. Automatically fades out and stops the music when the
 * visitor reaches the execution ending.
 */

import { useState, useEffect } from 'react';

import MusicOn from '../assets/MusicOn.png';
import MusicOff from '../assets/MusicOff.png';
import imperialAmbience from '../assets/audio/Smooth-As-Silk.mp3';

import '../StyleSheets/BackgroundMusic.css';

/**
 * Background music component.
 *
 * Manages audio playback, volume, mute functionality and the
 * execution ending's music fade-out effect.
 *
 * @param {Object} props - Component properties.
 * @param {React.RefObject<HTMLAudioElement>} props.audioRef -
 * Reference to the audio element used for playback.
 * @param {boolean} props.showControls - Determines whether the
 * visitor can access the music controls.
 * @param {boolean} props.isDead - Indicates whether the visitor
 * has reached the execution ending.
 *
 * @returns {JSX.Element} The audio element and music controls.
 */
export default function BackgroundMusic({ audioRef, showControls, isDead }) {
  const [isMuted, setIsMuted] = useState(false);

    /**
     * Sets the initial background music volume when the audio element
     * becomes available.
     *
     * @returns {void}
     */
    useEffect(() => {
    if (!audioRef.current) return;

    audioRef.current.volume = 0.12;
    }, [audioRef]);

    /**
     * Synchronises the React mute state with the audio element whenever
     * the mute setting changes.
     *
     * @returns {void}
     */
    useEffect(() => {
    if (!audioRef.current) return;

    audioRef.current.muted = isMuted;
    }, [audioRef, isMuted]);


    /**
     * Gradually reduces the background music volume when the visitor
     * reaches the execution ending.
     *
     * Stops playback and resets the audio position once the volume
     * reaches zero. Clears the fade interval during effect cleanup.
     *
     * @returns {Function|void} Cleanup function that clears the
     * fade interval, or undefined if no fade is required.
     */
    useEffect(() => {
    if (!isDead || !audioRef.current) return;

    const audio = audioRef.current;
    const fadeDuration = 1500;
    const startingVolume = audio.volume;
    const fadeInterval = 50;
    const volumeStep = startingVolume / (fadeDuration / fadeInterval);

    const fadeTimer = setInterval(() => {
        const nextVolume = Math.max(0, audio.volume - volumeStep);

        audio.volume = nextVolume;

        if (nextVolume <= 0) {
        clearInterval(fadeTimer);
        audio.pause();
        audio.currentTime = 0;
        }
    }, fadeInterval);

    return () => clearInterval(fadeTimer);
    }, [isDead, audioRef]);


    return (
    <div className="background-music-controls">
        <audio
        ref={audioRef}
        src={imperialAmbience}
        loop
        />

        {showControls && !isDead && (
        <button
            type="button"
            className="music-toggle"
            onClick={() => setIsMuted((previous) => !previous)}
            aria-label={isMuted ? 'Turn music on' : 'Turn music off'}
            title={isMuted ? 'Turn music on' : 'Turn music off'}
        >
            <img
            src={isMuted ? MusicOff : MusicOn}
            alt=""
            className="music-icon"
            />
        </button>
        )}
    </div>
    );
}

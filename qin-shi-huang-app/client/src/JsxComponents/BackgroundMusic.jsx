
import { useState, useEffect } from 'react';

import MusicOn from '../assets/MusicOn.png';
import MusicOff from '../assets/MusicOff.png';
import imperialAmbience from '../assets/audio/Smooth-As-Silk.mp3';

import '../StyleSheets/BackgroundMusic.css';

/**
 * Provides looping background music with a toggle button.
 *
 * Playback is initiated by the parent component when the visitor
 * enters the palace. Visitors can mute or restore the music.
 */
export default function BackgroundMusic({ audioRef, showControls, isDead }) {
  const [isMuted, setIsMuted] = useState(false);

// Set the initial background music volume.
useEffect(() => {
  if (!audioRef.current) return;

  audioRef.current.volume = 0.12;
}, [audioRef]);

// Synchronise the mute setting with the audio element.
useEffect(() => {
  if (!audioRef.current) return;

  audioRef.current.muted = isMuted;
}, [audioRef, isMuted]);


    // Gradually fade out the music when the visitor is executed.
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

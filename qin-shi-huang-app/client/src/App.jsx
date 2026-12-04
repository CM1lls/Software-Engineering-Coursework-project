import { useState, useEffect } from 'react';

import ChatBox from './JsxComponents/ChatBox';
import TrustStatus from './JsxComponents/TrustStatus';
import Portrait from './JsxComponents/Portrait';
import Frame from './JsxComponents/Frame';
import EmperorDialogue from './JsxComponents/EmperorDialogue';
import IntroScreen from './JsxComponents/IntroScreen';
import TransitionScreen from './JsxComponents/TransitionScreen';

import './App.css';

export default function App() {
  // State to track whether the user has entered/is entering the palace
  const [hasEntered, setHasEntered] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  // State to track the Emperor's trust score and mood
  const [trustScore, setTrustScore] = useState(50);
  const [mood, setMood] = useState('Regal');
  // State to track the Emperor's current portrait expression.
  const [portraitState, setPortraitState] = useState('neutral');

  // SState to track the Emperor's current dialogue text and status.
  const [imperialDialogue, setImperialDialogue] = useState({
    text: '',
    status: 'idle',
    onRevealComplete: null,
  });

  // Handle entering the palace
  const handleEnter = () => {
    if (transitioning) return;
    setTransitioning(true);
  };

  // Wait for fade to black before switching screens
  useEffect(() => {
    if (!transitioning) return;

    const timer = setTimeout(() => {
      setHasEntered(true);
    }, 1000);

    return () => clearTimeout(timer);
  }, [transitioning]);

  // Fade back in after the palace has rendered
  useEffect(() => {
    if (!hasEntered) return;

    const timer = setTimeout(() => {
      setTransitioning(false);
    }, 100);

    return () => clearTimeout(timer);
  }, [hasEntered]);
  
  return (
    <>
      {!hasEntered ? (
        <IntroScreen onEnter={handleEnter} />
      ) : (
        <div className="palace-container">

          {/* Palace heading */}
          <header className="palace-header">
            <div className="header-title">
              <h1>QIN SHI HUANG'S THRONE ROOM</h1>
            </div>

            <div className="header-decoration"></div>
          </header>

          {/* Trust status display */}
          <TrustStatus
            trustScore={trustScore}
            mood={mood}
          />

          {/* Framed images display */}
          <Frame />

          {/* Emperor portrait display */}
          <Portrait state={portraitState} />

          {/* Emperor dialogue display */}
          <EmperorDialogue
            text={imperialDialogue.text}
            status={imperialDialogue.status}
            onRevealComplete={imperialDialogue.onRevealComplete}
          />

          {/* Chat display */}
          <ChatBox
            setTrustScore={setTrustScore}
            setMood={setMood}
            setImperialDialogue={setImperialDialogue}
            setPortraitState={setPortraitState}
          />
        </div>
      )}
      <TransitionScreen active={transitioning} />
    </>
  );

}

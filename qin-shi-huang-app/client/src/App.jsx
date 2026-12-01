import { useState, useEffect } from 'react';

import ChatBox from './JsxComponents/ChatBox';
import TrustStatus from './JsxComponents/TrustStatus';
import Portrait from './JsxComponents/Portrait';
import Window from './JsxComponents/Window';
import IntroScreen from './JsxComponents/IntroScreen';
import TransitionScreen from './JsxComponents/TransitionScreen';

import './App.css';

export default function App() {

  const [hasEntered, setHasEntered] = useState(false);
  const [transitioning, setTransitioning] = useState(false);

  const [trustScore, setTrustScore] = useState(50);
  const [mood, setMood] = useState('Regal');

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

          {/* Events / window display */}
          <Window />

          {/* Emperor portrait display */}
          <Portrait />

          {/* Translator display */}
          <div className="translator">
            Translator / Servant Placeholder
          </div>

          {/* Chat display */}
          <ChatBox
            setTrustScore={setTrustScore}
            setMood={setMood}
          />
        </div>
      )}
      <TransitionScreen active={transitioning} />
    </>
  );

}

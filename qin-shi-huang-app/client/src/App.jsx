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
  const [isDead, setIsDead] = useState(false);
  const [aiEnabled, setAiEnabled] = useState(false);

  // Check on load whether backend has API keys active or is running in fast offline mode
  useEffect(() => {
    fetch('http://localhost:5000/api/status')
      .then((res) => res.json())
      .then((data) => setAiEnabled(Boolean(data.aiEnabled)))
      .catch(() => setAiEnabled(false));
  }, []);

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
          <header className="palace-header">
            <div className="header-title">
              <h1>QIN SHI HUANG'S PALACE</h1>
            </div>

            <div className="header-decoration"></div>
          </header>

          <section className="palace-left">
            <Window />

            <TrustStatus
              trustScore={trustScore}
              mood={mood}
              isDead={isDead}
            />

            <Portrait mood={mood} isDead={isDead} />

            <div className="translator">
              {aiEnabled
                ? 'Imperial Scribe: Live AI Extension Active'
                : 'Imperial Scribe: Offline Archive Mode'}
            </div>
          </section>

          <section className="palace-right">
            <ChatBox
              trustScore={trustScore}
              setTrustScore={setTrustScore}
              setMood={setMood}
              isDead={isDead}
              setIsDead={setIsDead}
            />
          </section>
        </div>
      )}

      <TransitionScreen active={transitioning} />
    </>
  );
}
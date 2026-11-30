
import { useState } from 'react';

import ChatBox from './JsxComponents/ChatBox';
import TrustStatus from './JsxComponents/TrustStatus';
import Portrait from './JsxComponents/Portrait';
import Window from './JsxComponents/Window';
import IntroScreen from './JsxComponents/IntroScreen';

import './App.css';

export default function App() {

  // Controls whether the user has entered the palace
  const [hasEntered, setHasEntered] = useState(false);

  // Store the Trust Score and Mood
  const [trustScore, setTrustScore] = useState(50);
  const [mood, setMood] = useState('Regal');

  // Display introduction screen before entering
  if (!hasEntered) {
    return (
      <IntroScreen
        onEnter={() => setHasEntered(true)}
      />
    );
  }

  // Main palace interface
  return (
    <div className="palace-container">

      {/* Page heading */}
      <header className="palace-header">
        <div className="header-title">
          <h1>QIN SHI HUANG'S PALACE</h1>
        </div>
        <div className="header-decoration"></div>
      </header>

      {/* Left side of the interface */}
      <section className="palace-left">

        <Window />

        <TrustStatus
          trustScore={trustScore}
          mood={mood}
        />

        <Portrait />

        <div className="translator">
          Translator / Servant Placeholder
        </div>

      </section>

      {/* Right side containing the chatbox */}
      <section className="palace-right">
        <ChatBox
          setTrustScore={setTrustScore}
          setMood={setMood}
        />
      </section>

    </div>
  );
}

import { useState } from 'react';
import ChatBox from './JsxComponents/ChatBox';
import TrustStatus from './JsxComponents/TrustStatus';
import './App.css';

export default function App() {
  //Store the Trust Score and Mood to be used by components
  const [trustScore, setTrustScore] = useState(50);
  const [mood, setMood] = useState('Regal');

  return (
    <div className="palace-container">

      {/* Page heading */}
      <header className="palace-header">
        <h1>Qin Shi Huang's Palace</h1>
      </header>

      {/* Left side of the interface */}
      <section className="palace-left">

        <div className="background-events">
            Window for Background Events Placeholder
        </div>

        <TrustStatus
          trustScore={trustScore}
          mood={mood}
        />

        <div className="emperor-image">
          <p>Qin Shi Huang Image Placeholder</p>
          {/* Add Emperor image here */}
        </div>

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

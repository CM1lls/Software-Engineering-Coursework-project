import { useState } from 'react';
import ChatBox from "./JsxComponents/ChatBox";
import TrustStatus from "./JsxComponents/TrustStatus";

export default function App() {

  // Store the trust score and mood
  const [trustScore, setTrustScore] = useState(50);
  const [mood, setMood] = useState('Regal');

  return (
    <div>
      <h1>Qin Shi Huang Court</h1>

      <TrustStatus 
        trustScore={trustScore}
        mood={mood}
      />

      <ChatBox
        setTrustScore={setTrustScore}
        setMood={setMood}
      />
    </div>
  );
}
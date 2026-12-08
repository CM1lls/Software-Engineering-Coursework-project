import { useState, useEffect } from 'react';

import ChatBox from './JsxComponents/ChatBox/ChatBox';
import TrustStatus from './JsxComponents/TrustStatus';
import Portrait from './JsxComponents/Portrait';
import Frame from './JsxComponents/Frame';
import EmperorDialogue from './JsxComponents/EmperorDialogue';
import IntroScreen from './JsxComponents/IntroScreen';
import TransitionScreen from './JsxComponents/TransitionScreen';
import DeathScreen from './JsxComponents/DeathScreen';
import AchievementScreen from './JsxComponents/AchievementScreen';

import './App.css';

export default function App() {
  // States to track whether the user has entered/is entering the palace
  const [hasEntered, setHasEntered] = useState(false);
  const [transitioning, setTransitioning] = useState(false);

  // States to track the Emperor's trust score and mood
  const [trustScore, setTrustScore] = useState(50);
  const [mood, setMood] = useState('Regal');

  // Tracks whether the visitor has achieved maximum imperial trust.
  const [hasMaxTrust, setHasMaxTrust] = useState(false);

  // Controls the visibility of the maximum-trust achievement popup.
  const [showMaxTrustAchievement, setShowMaxTrustAchievement] = useState(false);

  // State to track the Emperor's current portrait expression.
  const [portraitState, setPortraitState] = useState('idle');
  
  // Tracks whether the visitor has been executed.
  const [isDead, setIsDead] = useState(false);  

  // State to track the Emperor's current dialogue text and status.
  const [imperialDialogue, setImperialDialogue] = useState({
    text: '',
    status: 'idle',
    onRevealComplete: null,
  });

  // Determine the Emperor's expression from the visitor's trust score.
  const trustExpression =
    trustScore < 30
      ? 'angry'
      : trustScore > 70
        ? 'pleased'
        : 'neutral';

  // Thinking and talking take priority over the trust-based expression.
  const currentPortraitState =
    portraitState === 'idle' ? trustExpression : portraitState;
    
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
        <div className={`palace-container ${isDead ? 'death-shake' : ''}`}>

          {/* Palace heading */}
          <header className="palace-header">
            <div className="header-title">
              <h1>QIN SHI HUANG'S THRONE ROOM</h1>
            </div>

            <div className="header-decoration"></div>
          </header>

          {/* Emperor portrait and overlay elements */}
          <div className="emperor-panel">

            {/* Full-column portrait background */}
            <Portrait state={currentPortraitState} />

            {/* Trust status displayed over the portrait */}
            <TrustStatus
              trustScore={trustScore}
              mood={mood}
              hasMaxTrust={hasMaxTrust}
            />

            {/* Mandarin dialogue displayed over the portrait */}
            <EmperorDialogue
              text={imperialDialogue.text}
              status={imperialDialogue.status}
              onRevealComplete={imperialDialogue.onRevealComplete}
            />

          </div>

          {/* Framed images display */}
          <Frame />

          {/* Chat display */}
          <ChatBox
            trustScore={trustScore}
            setTrustScore={setTrustScore}
            setMood={setMood}
            setImperialDialogue={setImperialDialogue}
            setPortraitState={setPortraitState}
            setIsDead={setIsDead}
            isDead={isDead}
            hasMaxTrust={hasMaxTrust}
            setHasMaxTrust={setHasMaxTrust}
            onMaxTrustAchieved={() => setShowMaxTrustAchievement(true)}
            isAchievementOpen={showMaxTrustAchievement}
          />
        </div>
      )}
      <TransitionScreen active={transitioning} />

      {/* Display the execution sequence when the visitor reaches zero trust. */}
      <DeathScreen active={isDead} />

      {/* Display the imperial achievement when maximum trust is reached. */}
      <AchievementScreen
        active={showMaxTrustAchievement}
        onContinue={() => setShowMaxTrustAchievement(false)}
      />
    </>
  );

}

/**
 * @file App.jsx
 * @description Main application component for the Qin Shi Huang museum
 * experience. Manages the visitor's palace entry, trust state, Emperor's
 * portrait and dialogue, background music, and achievement screens.
 *
 * Coordinates the main React components and retrieves the initial
 * visitor state from the Express backend.
 */

import { useState, useEffect, useRef } from 'react';
import { FRAMES, DEFAULT_FRAME } from './JsxComponents/frameImages';

import ChatBox from './JsxComponents/ChatBox/ChatBox';
import TrustStatus from './JsxComponents/TrustStatus';
import Portrait from './JsxComponents/Portrait';
import Frame from './JsxComponents/Frame';
import EmperorDialogue from './JsxComponents/EmperorDialogue';
import IntroScreen from './JsxComponents/IntroScreen';
import TransitionScreen from './JsxComponents/TransitionScreen';
import DeathScreen from './JsxComponents/DeathScreen';
import AchievementScreen from './JsxComponents/AchievementScreen';
import BackgroundMusic from './JsxComponents/BackgroundMusic';
import WelcomePopup from './JsxComponents/WelcomePopup';

import './App.css';

/**
 * Main application component.
 *
 * Manages the overall museum experience, including visitor progression,
 * trust tracking, portrait expressions, dialogue presentation and
 * achievement states.
 *
 * @returns {JSX.Element} The complete museum experience interface.
 */
export default function App() {
  // States to track whether the user has entered/is entering the palace
  const [hasEntered, setHasEntered] = useState(false);
  const [transitioning, setTransitioning] = useState(false);

  // Controls the visibility of the initial welcome popup.
  const [showWelcomePopup, setShowWelcomePopup] = useState(false);

  // Trust state is initially unknown until retrieved from the backend.
  const [trustScore, setTrustScore] = useState(null);

  // Tracks whether the initial backend state has been retrieved.
  const [trustLoaded, setTrustLoaded] = useState(false);

  // Tracks whether the visitor has achieved maximum imperial trust.
  const [hasMaxTrust, setHasMaxTrust] = useState(false);

  // Controls the visibility of the maximum-trust achievement popup.
  const [showMaxTrustAchievement, setShowMaxTrustAchievement] = useState(false);

  // State to track the Emperor's current portrait expression.
  const [portraitState, setPortraitState] = useState('idle');
  
  // Tracks whether the visitor has been executed.
  const [isDead, setIsDead] = useState(false);  

  // Provides access to the background music audio element.
  const audioRef = useRef(null);

  // State to track the Emperor's current dialogue text and status.
  const [imperialDialogue, setImperialDialogue] = useState({
    text: '',
    status: 'idle',
    onRevealComplete: null,
  });

  // Tracks the current conversation topic for the Frame image.
  const [topicId, setTopicId] = useState(null);

  // Selects the image associated with the current topic.
  const frame = FRAMES[topicId] || DEFAULT_FRAME;

  // Controls the visibility of the backend connection error.
  const [showServerError, setShowServerError] = useState(false);

  /**
   * Retrieves the initial visitor state from the backend when the
   * application first loads.
   *
   * Validates the returned trust score and maximum-trust status before
   * updating the corresponding React states.
   *
   * The backend acts as the single source of truth for visitor trust.
   *
   * @returns {void}
   */
  useEffect(() => {
    const fetchInitialState = async () => {
      try {
        const response = await fetch(
          'http://localhost:5000/api/chat/reset',
          {
            method: 'POST',
          }
        );

        if (!response.ok) {
          throw new Error(
            `Server responded with status ${response.status}`
          );
        }

        const data = await response.json();

        if (
          !Number.isFinite(data.trustScore) ||
          typeof data.hasMaxTrust !== 'boolean'
        ) {
          throw new Error('The backend returned an invalid visitor state.');
        }

        setTrustScore(data.trustScore);
        setHasMaxTrust(data.hasMaxTrust);
        setTrustLoaded(true);

      } catch (error) {
        console.error('Unable to retrieve initial visitor state:', error);
      }
    };

    fetchInitialState();
  }, []);

  /**
   * Displays the welcome popup when the visitor first
   * enters the palace.
   *
   * @returns {void}
   */
  useEffect(() => {
    if (hasEntered) {
      setShowWelcomePopup(true);
    }
  }, [hasEntered]);

  /**
   * Determines the Emperor's idle facial expression based on the
   * visitor's current trust score.
   *
   * @type {string}
   * @returns {string} The expression to display: 'neutral', 'angry',
   * or 'pleased'.
   */
  const trustExpression =
    trustScore === null
      ? 'neutral'
      : trustScore < 30
        ? 'angry'
        : trustScore > 70
          ? 'pleased'
          : 'neutral';

  /**
   * Determines the portrait state currently displayed.
   *
   * Explicit portrait states, such as thinking and talking, take
   * priority over the expression determined by the trust score.
   *
   * @type {string}
   */
  const currentPortraitState =
    portraitState === 'idle' ? trustExpression : portraitState;
    
  /**
   * Handles the visitor's request to enter the Emperor's palace.
   *
   * Prevents entry if a transition is already occurring or the initial
   * visitor state has not yet loaded. Starts background music and
   * initiates the transition into the palace.
   *
   * @returns {void}
   */
  const handleEnter = () => {
    if (transitioning) return;

    // Display an error if the backend has not loaded.
    if (!trustLoaded) {
      setShowServerError(true);
      return;
    }

    setShowServerError(false);

    // Start playback directly from the visitor's button click.
    audioRef.current?.play().catch((error) => {
    console.warn('Background music could not start:', error);
    });

    setTransitioning(true);
  };
  

  /**
   * Handles the transition from the introduction screen to the palace.
   *
   * Waits for the fade-to-black transition to complete before displaying
   * the main palace interface. Clears the timeout if the effect is
   * cleaned up before completion.
   *
   * @returns {void}
   */
  useEffect(() => {
    if (!transitioning) return;

    const timer = setTimeout(() => {
      setHasEntered(true);
    }, 1000);

    return () => clearTimeout(timer);
  }, [transitioning]);

  /**
   * Handles the fade-in transition after the palace interface has rendered.
   *
   * Resets the transitioning state after a short delay, allowing the
   * palace screen to become visible.
   *
   * Clears the timeout when the effect is cleaned up.
   *
   * @returns {void}
   */
  useEffect(() => {
    if (!hasEntered) return;

    const timer = setTimeout(() => {
      setTransitioning(false);
    }, 100);

    return () => clearTimeout(timer);
  }, [hasEntered]);
  
  return (
    <>
    <BackgroundMusic
      audioRef={audioRef}
      showControls={hasEntered}
      isDead={isDead}
    />

      {!hasEntered ? (
        <IntroScreen
          onEnter={handleEnter}
          showServerError={showServerError}
        />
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

            {/* Shared container for the portrait and its overlay elements */}
            <div className="portrait-stage">

              {/* Emperor portrait */}
              <Portrait state={currentPortraitState} />

              {/* Trust status displayed over the portrait */}
              <TrustStatus
                trustScore={trustScore}
                hasMaxTrust={hasMaxTrust}
              />

              {/* Mandarin dialogue displayed over the portrait */}
              <EmperorDialogue
                text={imperialDialogue.text}
                status={imperialDialogue.status}
                onRevealComplete={imperialDialogue.onRevealComplete}
              />

            </div>

          </div>

          {/* Framed images display */}
          <Frame src={frame.src} alt={frame.alt} />

          {/* Chat display */}
          <ChatBox
            trustScore={trustScore}
            setTrustScore={setTrustScore}
            setImperialDialogue={setImperialDialogue}
            setPortraitState={setPortraitState}
            setIsDead={setIsDead}
            isDead={isDead}
            hasMaxTrust={hasMaxTrust}
            setHasMaxTrust={setHasMaxTrust}
            onMaxTrustAchieved={() => setShowMaxTrustAchievement(true)}
            isAchievementOpen={showMaxTrustAchievement}
            setTopicId={setTopicId}
          />
        </div>
      )}

      {/* Display the welcome popup when the visitor enters the palace. */}
      {showWelcomePopup && (
        <WelcomePopup
          onClose={() => setShowWelcomePopup(false)}
        />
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

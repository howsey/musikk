import React, { useEffect } from 'react';
import SvgDefs from './components/vocalsign/SvgDefs.jsx';
import LandingScreen from './components/vocalsign/LandingScreen.jsx';
import MenuScreen from './components/vocalsign/MenuScreen.jsx';
import TutorialScreen from './components/vocalsign/TutorialScreen.jsx';
import AuthModal from './components/vocalsign/AuthModal.jsx';
import PlayStage from './components/vocalsign/PlayStage.jsx';

let enginesBooted = false;

export default function VocalSignApp() {
  useEffect(() => {
    if (enginesBooted) return;
    enginesBooted = true;
    // Boot auth & real-time MediaPipe/Tone.js controllers once the React DOM is mounted
    Promise.all([
      import('./auth.js'),
      import('./main.js')
    ]).catch((err) => {
      console.error('[VocalSign] Failed to boot runtime modules:', err);
    });
  }, []);

  return (
    <>
      <SvgDefs />
      <div className="fluid-bg" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <LandingScreen />
      <MenuScreen />
      <TutorialScreen />
      <AuthModal />
      <PlayStage />
      <div id="app-toast" className="app-toast" role="status" aria-live="polite" hidden />
    </>
  );
}

import React from 'react';
import StepsFlow from './StepsFlow.jsx';
import GestureGuide from './GestureGuide.jsx';

export default function TutorialScreen() {
  return (
    <section className="tutorial screen" id="tutorial">
      <nav className="l-nav tut-nav" aria-label="Navigasi panduan">
        <div className="l-brand">
          <img src="/assets/logo-icon.png" alt="" width="36" height="36" />
          <span>Panduan</span>
        </div>
        <div className="l-actions">
          <button className="outline-btn" type="button" data-back>Kembali</button>
          <button className="primary-btn" type="button" data-go="app">Mulai main</button>
        </div>
      </nav>

      <div className="tut-wrap">
        <div className="lp-sec-head">
          <span className="lp-eyebrow">Cara pakai</span>
          <h2 className="lp-sec-title">Empat langkah singkat</h2>
        </div>

        <StepsFlow />

        <div className="guide-subhead">
          <h3>Daftar gestur &amp; simulasi chord</h3>
        </div>

        <GestureGuide />

        <div className="tut-actions">
          <button className="outline-btn" type="button" data-back>Kembali</button>
          <button className="primary-btn" type="button" data-go="app">Mulai main sekarang</button>
        </div>
      </div>
    </section>
  );
}

import React from 'react';

export default function StepsFlow() {
  return (
    <div className="steps-flow">
      <div className="step-card">
        <div className="step-visual">
          <span className="step-num-pill">01</span>
          <svg viewBox="0 0 160 84" fill="none" aria-hidden="true">
            <rect x="24" y="10" width="112" height="64" rx="10" className="sv-box" />
            <path d="M34 22V16H40M126 22V16H120M34 62V68H40M126 62V68H120" stroke="var(--left)" strokeWidth="2" strokeLinecap="round" />
            <circle cx="62" cy="44" r="11" className="diag-circ-l" />
            <rect x="87" y="33" width="22" height="22" rx="6" className="diag-circ-r" />
            <circle cx="80" cy="18" r="2.5" fill="var(--ok)" />
          </svg>
        </div>
        <h3>Buka kamera</h3>
        <p>Posisikan kedua tangan</p>
      </div>

      <div className="flow-arrow" aria-hidden="true">
        <svg width="26" height="26" viewBox="0 0 28 28" fill="none">
          <path d="M4 14H23M23 14L17 8M23 14L17 20" stroke="var(--left)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>

      <div className="step-card">
        <div className="step-visual">
          <span className="step-num-pill c-left">02</span>
          <svg viewBox="0 0 170 86" fill="none" aria-hidden="true">
            <g stroke="var(--left)" strokeWidth="2.6" strokeLinecap="round">
              <path d="M46 68 L30 48 M46 68 L38 22 M46 68 L48 18 M46 68 L58 24 M46 68 L66 36" />
              <circle cx="46" cy="68" r="3.5" fill="var(--left)" />
              <circle cx="38" cy="22" r="3" fill="var(--left)" />
              <circle cx="48" cy="18" r="3" fill="var(--left)" />
              <circle cx="58" cy="24" r="3" fill="var(--left)" />
            </g>
            <rect x="82" y="22" width="72" height="42" rx="9" className="sv-box" />
            <text x="118" y="49" textAnchor="middle" fill="var(--left)" className="sv-label-lg">C – B</text>
          </svg>
        </div>
        <h3>Tangan kiri</h3>
        <p>Pilih nada dasar</p>
      </div>

      <div className="flow-arrow" aria-hidden="true">
        <svg width="26" height="26" viewBox="0 0 28 28" fill="none">
          <path d="M4 14H23M23 14L17 8M23 14L17 20" stroke="var(--right)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>

      <div className="step-card">
        <div className="step-visual">
          <span className="step-num-pill c-right">03</span>
          <svg viewBox="0 0 184 86" fill="none" aria-hidden="true">
            <g stroke="var(--right)" strokeWidth="2.6" strokeLinecap="round">
              <path d="M44 68 L34 24 M44 68 L44 20 M44 68 L54 24 M44 68 L64 34" />
              <rect x="41" y="65" width="6" height="6" rx="1.5" fill="var(--right)" />
              <rect x="31" y="21" width="6" height="6" rx="1.5" fill="var(--right)" />
              <rect x="41" y="17" width="6" height="6" rx="1.5" fill="var(--right)" />
              <rect x="51" y="21" width="6" height="6" rx="1.5" fill="var(--right)" />
            </g>
            <rect x="78" y="16" width="90" height="24" rx="7" className="sv-box" />
            <text x="123" y="32" textAnchor="middle" fill="var(--right)" className="sv-mono">Maj · Min · 7</text>
            <rect x="78" y="46" width="90" height="24" rx="7" className="sv-box" />
            <text x="123" y="62" textAnchor="middle" fill="var(--ink)" className="sv-mono">Diam · Oct ±1</text>
          </svg>
        </div>
        <h3>Tangan kanan</h3>
        <p>Chord, diam &amp; oktaf</p>
      </div>

      <div className="flow-arrow" aria-hidden="true">
        <svg width="26" height="26" viewBox="0 0 28 28" fill="none">
          <path d="M4 14H23M23 14L17 8M23 14L17 20" stroke="var(--ok)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>

      <div className="step-card">
        <div className="step-visual">
          <span className="step-num-pill c-ok">04</span>
          <svg viewBox="0 0 176 86" fill="none" aria-hidden="true">
            <path d="M18 30 Q30 12 42 30 T66 30 T90 30 T114 30 T138 30 T158 30" stroke="var(--ok)" strokeWidth="2.6" strokeLinecap="round" fill="none" />
            <g transform="translate(26,46)">
              <rect x="0" y="0" width="16" height="28" rx="3" className="mini-wkey" />
              <rect x="18" y="0" width="16" height="28" rx="3" fill="var(--right)" />
              <rect x="36" y="0" width="16" height="28" rx="3" className="mini-wkey" />
              <rect x="54" y="0" width="16" height="28" rx="3" fill="var(--left)" />
              <rect x="72" y="0" width="16" height="28" rx="3" className="mini-wkey" />
              <rect x="90" y="0" width="16" height="28" rx="3" fill="var(--left)" />
              <rect x="108" y="0" width="16" height="28" rx="3" className="mini-wkey" />
              <rect x="11" y="0" width="10" height="16" rx="2" fill="var(--chord-bg)" />
              <rect x="29" y="0" width="10" height="16" rx="2" fill="var(--chord-bg)" />
              <rect x="65" y="0" width="10" height="16" rx="2" fill="var(--chord-bg)" />
              <rect x="83" y="0" width="10" height="16" rx="2" fill="var(--chord-bg)" />
              <rect x="101" y="0" width="10" height="16" rx="2" fill="var(--chord-bg)" />
            </g>
          </svg>
        </div>
        <h3>Langsung bunyi</h3>
        <p>Mainkan &amp; atur tone</p>
      </div>
    </div>
  );
}

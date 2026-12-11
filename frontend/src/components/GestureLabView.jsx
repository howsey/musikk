import React, { useState } from 'react';

const LEFT_GESTURE_ROWS = [
  { key: 'C', fingers: '1 finger (Index)', keyHint: '1', label: 'C' },
  { key: 'D', fingers: '2 fingers (Index + Middle)', keyHint: '2', label: 'D' },
  { key: 'E', fingers: '3 fingers (Index + Mid + Ring)', keyHint: '3', label: 'E' },
  { key: 'F', fingers: '4 fingers (All except Thumb)', keyHint: '4', label: 'F' },
  { key: 'G', fingers: '5 fingers (Open hand)', keyHint: '5', label: 'G' },
  { key: 'A', fingers: 'Thumb only', keyHint: '6', label: 'A' },
  { key: 'B', fingers: 'Thumb + Index', keyHint: '7', label: 'B' }
];

const RIGHT_GESTURE_ROWS = [
  { key: 'REST', fingers: '✊ Closed Fist (0 fingers)', keyHint: '0 / Space', label: 'Diam (Mute sound)', isRest: true },
  { key: 'Major', fingers: '☝️ 1 finger (Index)', keyHint: 'Q', label: 'Major (bright, happy)' },
  { key: 'Minor', fingers: '✌️ 2 fingers (Index + Middle)', keyHint: 'W', label: 'Minor (warm, moody)' },
  { key: 'Dom7', fingers: '🤟 3 fingers (Idx + Mid + Ring)', keyHint: 'E', label: 'Dominant 7 (blues / tension)' },
  { key: 'Maj7', fingers: '🖖 4 fingers (No thumb)', keyHint: 'R', label: 'Major 7 (jazzy, dreamy)' },
  { key: 'Min7', fingers: '🖐️ 5 fingers (Open hand)', keyHint: 'T', label: 'Minor 7 (neo-soul, smooth)' },
  { key: 'SharpMaj', fingers: '👆👍 Thumb + 1 finger (Index)', keyHint: 'Y', label: '# Major (root +1 semitone)' },
  { key: 'SharpMin', fingers: '👍✌️ Thumb + 2 fingers', keyHint: 'U', label: '# Minor (e.g. F#m, C#m)' },
  { key: 'Sus4', fingers: '🤙 Shaka (Thumb + Pinky)', keyHint: 'I', label: 'Sus4 (suspended, cinematic)' }
];

const CHALLENGES = [
  { title: 'Play C Major', root: 'C', qualityKey: 'Major', leftHint: '1 finger (Index)', rightHint: '1 finger (Index)' },
  { title: 'Play D Minor', root: 'D', qualityKey: 'Minor', leftHint: '2 fingers (Index + Mid)', rightHint: '2 fingers (Index + Mid)' },
  { title: 'Play F# Minor', root: 'F', qualityKey: 'SharpMin', leftHint: '4 fingers (no thumb)', rightHint: 'Thumb + 2 fingers (👍✌️)' },
  { title: 'Play G Sus4 (Shaka)', root: 'G', qualityKey: 'Sus4', leftHint: '5 fingers (open hand)', rightHint: 'Shaka (Thumb + Pinky 🤙)' },
  { title: 'Mute / Diam with Right Fist', root: null, qualityKey: 'REST', leftHint: 'Any (Left fist ignored)', rightHint: 'Closed fist (0 fingers ✊)' }
];

export default function GestureLabView({
  active,
  rootNote,
  activeQualityKey,
  swapHands,
  onTriggerPracticeChord
}) {
  const [challengeIdx, setChallengeIdx] = useState(0);
  const challenge = CHALLENGES[challengeIdx];

  const rootMatch = challenge.root === null ? true : rootNote === challenge.root;
  const qualityMatch = challenge.qualityKey === null ? true : activeQualityKey === challenge.qualityKey;
  const challengeDone = rootMatch && qualityMatch;

  return (
    <main className={`hw-view ${active ? 'active' : ''}`} aria-label="Learn gestures">
      {/* Interactive Practice Challenge Banner */}
      <section className="hw-module hw-pad practice-banner">
        <div className="practice-left">
          <span className="practice-tag mono-val">
            INTERACTIVE PRACTICE ({challengeIdx + 1}/{CHALLENGES.length})
          </span>
          <h2 className="practice-title">{challenge.title}</h2>
          <div className="practice-checks">
            <span className={`p-check ${rootMatch ? 'ok' : ''}`}>
              {rootMatch ? '✓' : '○'} {swapHands ? 'Right' : 'Left'} hand: {challenge.leftHint}
            </span>
            <span className={`p-check ${qualityMatch ? 'ok' : ''}`}>
              {qualityMatch ? '✓' : '○'} {swapHands ? 'Left' : 'Right'} hand: {challenge.rightHint}
            </span>
          </div>
        </div>

        <div className="practice-actions">
          {challengeDone && <span className="practice-success mono-val">✓ Nailed it!</span>}
          <button
            type="button"
            className="hw-boot-btn"
            onClick={() => setChallengeIdx((i) => (i + 1) % CHALLENGES.length)}
          >
            Next challenge →
          </button>
        </div>
      </section>

      {/* 2-Column Gesture Guide (Click any row to audition it) */}
      <div className="hw-lab-grid">
        <section className="hw-module hw-pad">
          <div className="hw-module-header">
            <span className="hw-section-title">
              <span className="joint-shape circle" aria-hidden="true" />{' '}
              {swapHands ? 'RIGHT' : 'LEFT'} HAND · 7 ROOT NOTES (FIST IGNORED)
            </span>
            <span className="hw-section-tag mono-val">CLICK OR PRESS 1–7</span>
          </div>
          <div className="hw-map-list">
            {LEFT_GESTURE_ROWS.map((row) => {
              const isMatched = rootNote === row.key && activeQualityKey !== 'REST';
              return (
                <button
                  key={row.key}
                  type="button"
                  className={`hw-map-row clickable-row ${isMatched ? 'matched-left' : ''}`}
                  onClick={() => onTriggerPracticeChord(row.key, undefined)}
                >
                  <span className="map-name">{row.fingers}</span>
                  <span className="map-vec mono-val">Key {row.keyHint}</span>
                  <span className="map-target mono-val">{row.label}</span>
                </button>
              );
            })}
            <div className="hw-map-row" aria-label="Left hand fist ignored">
              <span className="map-name">Closed Fist (0 fingers)</span>
              <span className="map-vec mono-val">Unassigned</span>
              <span className="map-target mono-val">Ignored (No Class)</span>
            </div>
          </div>
        </section>

        <section className="hw-module hw-pad">
          <div className="hw-module-header">
            <span className="hw-section-title">
              <span className="joint-shape square" aria-hidden="true" />{' '}
              {swapHands ? 'LEFT' : 'RIGHT'} HAND · 11 CHORD, MUTE &amp; OCTAVE CLASSES
            </span>
            <span className="hw-section-tag mono-val">FIST = DIAM · Q–I</span>
          </div>
          <div className="hw-map-list">
            {RIGHT_GESTURE_ROWS.map((row) => {
              const isMatched = activeQualityKey === row.key;
              return (
                <button
                  key={row.key}
                  type="button"
                  className={`hw-map-row clickable-row ${
                    isMatched ? (row.isRest ? 'matched-rest' : 'matched-right') : ''
                  }`}
                  onClick={() => onTriggerPracticeChord(undefined, row.key)}
                >
                  <span className="map-name">{row.fingers}</span>
                  <span className="map-vec mono-val">Key {row.keyHint}</span>
                  <span className={`map-target mono-val ${row.isRest ? 'rest' : ''}`}>
                    {row.label}
                  </span>
                </button>
              );
            })}
            <div className="hw-map-row" aria-label="Thumbs up octave up">
              <span className="map-name">👍 Thumbs Up (1-Frame)</span>
              <span className="map-vec mono-val">Static</span>
              <span className="map-target mono-val">Octave +1 (Up)</span>
            </div>
            <div className="hw-map-row" aria-label="Thumbs down octave down">
              <span className="map-name">👎 Thumbs Down (1-Frame)</span>
              <span className="map-vec mono-val">Static</span>
              <span className="map-target mono-val">Octave -1 (Down)</span>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

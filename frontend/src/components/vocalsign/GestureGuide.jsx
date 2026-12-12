import React, { useState, useMemo } from 'react';
import { getChordNotes } from '../../musicTheory.js';

const TUT_LEFT = [
  { root: 'C', short: '1 jari', fingers: [0, 1, 0, 0, 0] },
  { root: 'D', short: '2 jari', fingers: [0, 1, 1, 0, 0] },
  { root: 'E', short: '3 jari', fingers: [0, 1, 1, 1, 0] },
  { root: 'F', short: '4 jari', fingers: [0, 1, 1, 1, 1] },
  { root: 'G', short: '5 jari', fingers: [1, 1, 1, 1, 1] },
  { root: 'A', short: 'Jempol', fingers: [1, 0, 0, 0, 0] },
  { root: 'B', short: 'J+T', fingers: [1, 1, 0, 0, 0] }
];

const TUT_RIGHT = [
  { id: 'Major', badge: 'Major', short: '1 jari', quality: 'Major', isSharp: false, fingers: [0, 1, 0, 0, 0] },
  { id: 'Minor', badge: 'Minor', short: '2 jari', quality: 'Minor', isSharp: false, fingers: [0, 1, 1, 0, 0] },
  { id: 'Dom7', badge: 'Dom7', short: '3 jari', quality: 'Dom7', isSharp: false, fingers: [0, 1, 1, 1, 0] },
  { id: 'Maj7', badge: 'Maj7', short: '4 jari', quality: 'Maj7', isSharp: false, fingers: [0, 1, 1, 1, 1] },
  { id: 'Min7', badge: 'Min7', short: '5 jari', quality: 'Min7', isSharp: false, fingers: [1, 1, 1, 1, 1] },
  { id: 'SharpMaj', badge: '♯ Maj', short: 'J+1', quality: 'Major', isSharp: true, fingers: [1, 1, 0, 0, 0] },
  { id: 'SharpMin', badge: '♯ Min', short: 'J+2', quality: 'Minor', isSharp: true, fingers: [1, 1, 1, 0, 0] },
  { id: 'Sus4', badge: 'Sus4', short: 'Shaka', quality: 'Sus4', isSharp: false, fingers: [1, 0, 0, 0, 1] }
];

function FingerBars({ fingers, cls }) {
  return (
    <div className="fbars" aria-hidden="true">
      {fingers.map((on, idx) => (
        <span key={idx} className={`fb${on ? ` ${cls}` : ''}`} />
      ))}
    </div>
  );
}

export default function GestureGuide() {
  const [selL, setSelL] = useState(TUT_LEFT[4]); // G
  const [selR, setSelR] = useState(TUT_RIGHT[3]); // Maj7
  const [oct, setOct] = useState(3);

  const result = useMemo(() => {
    if (selR.kind === 'mute') {
      return { muted: true, chord: 'Diam', notes: 'Suara berhenti' };
    }
    if (selR.kind === 'oct') {
      return { muted: false, chord: `Oct ${oct}`, notes: 'Jempol atas (+1) · bawah (−1)' };
    }
    const info = getChordNotes(selL.root, selR.isSharp, selR.quality, oct);
    const voicing = info.notes.slice(1).map((n) => n.replace(/\d+$/, '').replace('#', '♯'));
    return {
      muted: false,
      chord: info.chordName.replace('#', '♯'),
      notes: voicing.join(' · ')
    };
  }, [selL, selR, oct]);

  const handleOctClick = () => {
    const nextOct = oct >= 4 ? 2 : oct + 1;
    setOct(nextOct);
    setSelR({ id: 'OCT', badge: `Oct ${nextOct}`, short: 'Jempol ↑/↓', kind: 'oct' });
  };

  return (
    <div className="guide-shell" aria-live="polite">
      <div className="sim-bar">
        <div className="sim-box left">
          <div>
            <small>Tangan kiri</small>
            <strong>{selL.root}</strong>
          </div>
          <span>{selL.short}</span>
        </div>
        <div className="sim-op" aria-hidden="true">+</div>
        <div className="sim-box right">
          <div>
            <small>Tangan kanan</small>
            <strong>{selR.badge}</strong>
          </div>
          <span>{selR.short}</span>
        </div>
        <div className="sim-op" aria-hidden="true">=</div>
        <div className={`sim-box res${result.muted ? ' is-muted' : ''}`}>
          <div>
            <small>Hasil chord</small>
            <strong>{result.chord}</strong>
          </div>
          <span>{result.notes}</span>
        </div>
      </div>

      <div className="guide-cols">
        <div className="g-col">
          <div className="g-col-head">
            <span className="g-tag left">Tangan kiri · Nada dasar</span>
            <span>7 pola (C – B)</span>
          </div>
          <div className="g-mini-grid">
            {TUT_LEFT.map((item) => (
              <button
                key={item.root}
                type="button"
                className={`g-tile${selL.root === item.root ? ' active-l' : ''}`}
                onClick={() => setSelL(item)}
              >
                <strong>{item.root}</strong>
                <FingerBars fingers={item.fingers} cls="l" />
                <small>{item.short}</small>
              </button>
            ))}
            <div className="g-tile is-neutral">
              <strong>—</strong>
              <FingerBars fingers={[0, 0, 0, 0, 0]} cls="l" />
              <small>Netral</small>
            </div>
          </div>
        </div>

        <div className="g-col">
          <div className="g-col-head">
            <span className="g-tag right">Tangan kanan · Chord &amp; kontrol</span>
            <span>8 chord + Diam + Oktaf</span>
          </div>
          <div className="g-mini-grid">
            {TUT_RIGHT.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`g-tile is-right${selR.id === item.id ? ' active-r' : ''}`}
                onClick={() => setSelR(item)}
              >
                <strong>{item.badge}</strong>
                <FingerBars fingers={item.fingers} cls="r" />
                <small>{item.short}</small>
              </button>
            ))}
            <button
              type="button"
              className={`g-tile is-right is-mute span-2${selR.kind === 'mute' ? ' active-r' : ''}`}
              onClick={() => setSelR({ id: 'MUTE', badge: 'Diam', short: 'Kepalan', kind: 'mute' })}
            >
              <strong>Diam (Mute)</strong>
              <small>Kepalan kanan</small>
            </button>
            <button
              type="button"
              className={`g-tile is-right is-oct span-2${selR.kind === 'oct' ? ' active-r' : ''}`}
              onClick={handleOctClick}
            >
              <strong>Oct +1 / −1</strong>
              <small>Jempol ↑ / ↓</small>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

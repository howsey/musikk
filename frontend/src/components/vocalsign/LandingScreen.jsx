import React, { useEffect, useRef, useState } from 'react';
import StepsFlow from './StepsFlow.jsx';
import GestureGuide from './GestureGuide.jsx';
import EvalDashboard from './EvalDashboard.jsx';

const NS = 'http://www.w3.org/2000/svg';

function makeSvgEl(tag, attrs = {}) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
}

function EqDivider({ variant = '' }) {
  return (
    <div className={`lp-eq-divider${variant ? ` ${variant}` : ''}`} aria-hidden="true">
      <span className="eq-rule" />
      <span className="eq-wave">
        {Array.from({ length: 11 }, (_, i) => (
          <i key={i} />
        ))}
      </span>
      <span className="eq-rule" />
    </div>
  );
}

export default function LandingScreen() {
  const landingRef = useRef(null);
  const waveSvgRef = useRef(null);
  const birdHoveredRef = useRef(false);
  const [activeNav, setActiveNav] = useState('home');

  useEffect(() => {
    const landing = landingRef.current;
    if (!landing) return undefined;
    const secIds = ['home', 'about', 'cara-pakai', 'akurasi'];
    const onScroll = () => {
      const scrollTop = landing.scrollTop + 140;
      let current = 'home';
      for (const id of secIds) {
        const sec = document.getElementById(id);
        if (sec && sec.offsetTop <= scrollTop) current = id;
      }
      setActiveNav(current);
    };
    landing.addEventListener('scroll', onScroll, { passive: true });
    return () => landing.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const waveSvg = waveSvgRef.current;
    if (!waveSvg) return undefined;
    waveSvg.innerHTML = '';

    const defs = makeSvgEl('defs');
    const gMain = makeSvgEl('linearGradient', { id: 'vs-mw-main', x1: '0%', y1: '0%', x2: '100%', y2: '0%' });
    gMain.append(
      makeSvgEl('stop', { offset: '0%', 'stop-color': '#97AFFD', 'stop-opacity': '0' }),
      makeSvgEl('stop', { offset: '28%', 'stop-color': '#97AFFD', 'stop-opacity': '0.24' }),
      makeSvgEl('stop', { offset: '62%', 'stop-color': '#97AFFD', 'stop-opacity': '0.78' }),
      makeSvgEl('stop', { offset: '84%', 'stop-color': '#FF9F43', 'stop-opacity': '0.78' }),
      makeSvgEl('stop', { offset: '100%', 'stop-color': '#3ECF8E', 'stop-opacity': '0.16' })
    );
    const gFill = makeSvgEl('linearGradient', { id: 'vs-mw-fill', x1: '0%', y1: '0%', x2: '0%', y2: '100%' });
    gFill.append(
      makeSvgEl('stop', { offset: '0%', 'stop-color': '#97AFFD', 'stop-opacity': '0.16' }),
      makeSvgEl('stop', { offset: '100%', 'stop-color': '#97AFFD', 'stop-opacity': '0' })
    );
    const gAmber = makeSvgEl('linearGradient', { id: 'vs-mw-amber', x1: '0%', y1: '0%', x2: '100%', y2: '0%' });
    gAmber.append(
      makeSvgEl('stop', { offset: '0%', 'stop-color': '#FF9F43', 'stop-opacity': '0' }),
      makeSvgEl('stop', { offset: '44%', 'stop-color': '#FF9F43', 'stop-opacity': '0.18' }),
      makeSvgEl('stop', { offset: '76%', 'stop-color': '#FF9F43', 'stop-opacity': '0.68' }),
      makeSvgEl('stop', { offset: '100%', 'stop-color': '#97AFFD', 'stop-opacity': '0.1' })
    );
    const gStaff = makeSvgEl('linearGradient', { id: 'vs-mw-staff', x1: '0%', y1: '0%', x2: '100%', y2: '0%' });
    gStaff.append(
      makeSvgEl('stop', { offset: '0%', 'stop-color': '#97AFFD', 'stop-opacity': '0' }),
      makeSvgEl('stop', { offset: '42%', 'stop-color': '#97AFFD', 'stop-opacity': '0.12' }),
      makeSvgEl('stop', { offset: '84%', 'stop-color': '#FF9F43', 'stop-opacity': '0.16' }),
      makeSvgEl('stop', { offset: '100%', 'stop-color': '#FF9F43', 'stop-opacity': '0' })
    );
    defs.append(gMain, gFill, gAmber, gStaff);
    waveSvg.appendChild(defs);

    const staffPaths = Array.from({ length: 5 }, () => {
      const p = makeSvgEl('path', { fill: 'none', stroke: 'url(#vs-mw-staff)', 'stroke-width': '1.05' });
      waveSvg.appendChild(p);
      return p;
    });

    const waveFillPath = makeSvgEl('path', { fill: 'url(#vs-mw-fill)' });
    const mainWavePath = makeSvgEl('path', { fill: 'none', stroke: 'url(#vs-mw-main)', 'stroke-width': '2.8', 'stroke-linecap': 'round' });
    const amberWavePath = makeSvgEl('path', { fill: 'none', stroke: 'url(#vs-mw-amber)', 'stroke-width': '2.1', 'stroke-linecap': 'round' });
    waveSvg.append(waveFillPath, mainWavePath, amberWavePath);

    const node1Ring = makeSvgEl('circle', { r: '10', fill: 'none', stroke: '#97AFFD', 'stroke-opacity': '0.34', 'stroke-width': '1.5' });
    const node1Dot = makeSvgEl('circle', { r: '4.5', fill: '#97AFFD' });
    const node2Ring = makeSvgEl('circle', { r: '12', fill: 'none', stroke: '#FF9F43', 'stroke-opacity': '0.32', 'stroke-width': '1.5' });
    const node2Dot = makeSvgEl('circle', { r: '5', fill: '#FF9F43' });
    const node3Dot = makeSvgEl('circle', { r: '3.6', fill: '#3ECF8E' });

    const noteGroup = makeSvgEl('g', { opacity: '0.76', stroke: '#97AFFD', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' });
    noteGroup.append(
      makeSvgEl('path', { d: 'M8 22V6l14-3v15' }),
      makeSvgEl('circle', { cx: '4.5', cy: '22', r: '3.5', fill: '#97AFFD', stroke: 'none' }),
      makeSvgEl('circle', { cx: '18.5', cy: '18', r: '3.5', fill: '#FF9F43', stroke: 'none' })
    );
    waveSvg.append(node1Ring, node1Dot, node2Ring, node2Dot, node3Dot, noteGroup);

    const sampleMainY = (x, phase, ampScale) => {
      const u = Math.max(0, Math.min(1, (x - 160) / 1280));
      const base = 396 - u * 118 + Math.sin(u * Math.PI) * -22;
      const env = Math.pow(Math.sin(u * Math.PI), 0.75);
      return (
        base +
        Math.sin(x * 0.0092 - phase * 1.45) * 34 * env * ampScale +
        Math.sin(x * 0.0195 + phase * 0.9) * 11 * env * ampScale
      );
    };

    const sampleAmberY = (x, phase, ampScale) => {
      const u = Math.max(0, Math.min(1, (x - 240) / 1200));
      const base = 412 - u * 136 + Math.sin(u * Math.PI) * 14;
      const env = Math.pow(Math.sin(u * Math.PI), 0.8);
      return (
        base +
        Math.cos(x * 0.0085 - phase * 1.15 + 1.2) * 28 * env * ampScale +
        Math.sin(x * 0.017 - phase * 1.6) * 9 * env * ampScale
      );
    };

    let hoverEnergy = 0;
    let wavePhase = 0;
    let prevFrameSec = 0;
    let rafId = 0;
    const rootEl = document.documentElement;
    const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');

    const renderWave = (tSec) => {
      const dt = prevFrameSec ? Math.min(0.05, Math.max(0, tSec - prevFrameSec)) : 0.016;
      prevFrameSec = tSec;
      hoverEnergy += ((birdHoveredRef.current ? 1 : 0) - hoverEnergy) * Math.min(1, dt * 6);
      wavePhase += dt * (1.15 + hoverEnergy * 0.95);
      const ampScale = 1 + hoverEnergy * 0.34;

      for (let s = 0; s < 5; s++) {
        let d = '';
        const offY = s * 15;
        for (let x = 200; x <= 1440; x += 40) {
          const u = (x - 200) / 1240;
          const y = 342 + offY - u * 118 - Math.sin(u * Math.PI) * 26 + Math.sin(x * 0.0055 - wavePhase * 0.65 + s * 0.14) * (7 * ampScale);
          d += x === 200 ? `M${x} ${y.toFixed(1)}` : `L${x} ${y.toFixed(1)}`;
        }
        staffPaths[s].setAttribute('d', d);
      }

      let dMain = '';
      for (let x = 160; x <= 1440; x += 20) {
        const y = sampleMainY(x, wavePhase, ampScale);
        dMain += x === 160 ? `M${x} ${y.toFixed(1)}` : `L${x} ${y.toFixed(1)}`;
      }
      mainWavePath.setAttribute('d', dMain);
      waveFillPath.setAttribute('d', `${dMain}L1440 500L160 500Z`);

      let dAmber = '';
      for (let x = 240; x <= 1440; x += 20) {
        const y = sampleAmberY(x, wavePhase, ampScale);
        dAmber += x === 240 ? `M${x} ${y.toFixed(1)}` : `L${x} ${y.toFixed(1)}`;
      }
      amberWavePath.setAttribute('d', dAmber);

      const x1 = 670;
      const y1 = sampleMainY(x1, wavePhase, ampScale);
      const x2 = 890;
      const y2 = sampleMainY(x2, wavePhase, ampScale);
      const x3 = 786;
      const y3 = sampleAmberY(x3, wavePhase, ampScale);
      const pulse = 1 + 0.16 * Math.sin(wavePhase * 3.2);
      node1Dot.setAttribute('cx', x1);
      node1Dot.setAttribute('cy', y1.toFixed(1));
      node1Ring.setAttribute('cx', x1);
      node1Ring.setAttribute('cy', y1.toFixed(1));
      node1Ring.setAttribute('r', (9.5 * pulse).toFixed(1));
      node2Dot.setAttribute('cx', x2);
      node2Dot.setAttribute('cy', y2.toFixed(1));
      node2Ring.setAttribute('cx', x2);
      node2Ring.setAttribute('cy', y2.toFixed(1));
      node2Ring.setAttribute('r', (11.5 * pulse).toFixed(1));
      node3Dot.setAttribute('cx', x3);
      node3Dot.setAttribute('cy', y3.toFixed(1));

      const noteY = Math.min(y1, y2) - 42 + Math.sin(wavePhase * 2.1) * 7;
      const noteRot = Math.sin(wavePhase * 1.8) * (4 + hoverEnergy * 5);
      noteGroup.setAttribute('transform', `translate(806, ${noteY.toFixed(1)}) rotate(${noteRot.toFixed(1)} 10 12)`);
    };

    renderWave(0);
    const loop = (ts) => {
      if (!document.hidden && rootEl.dataset.screen === 'landing' && !rootEl.dataset.reduced && !reducedMq.matches) {
        renderWave(ts / 1000);
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <section className="landing screen" id="landing" ref={landingRef}>
      <div className="hero-zone" id="home">
        <svg id="hero-wave-svg" ref={waveSvgRef} className="hero-wave-svg" viewBox="0 0 1440 620" preserveAspectRatio="xMidYMid slice" aria-hidden="true" />
        <nav className="l-nav" aria-label="Navigasi utama">
          <button className="l-brand" type="button" data-scroll-top aria-label="VocalSign ke atas">
            <img src="/assets/logo-icon.png" alt="" width="36" height="36" />
            <span>VocalSign</span>
          </button>
          <div className="l-links" id="landing-nav-links">
            <a href="#home" className={activeNav === 'home' ? 'is-active' : ''} data-nav="home">Home</a>
            <a href="#about" className={activeNav === 'about' ? 'is-active' : ''} data-nav="about">About us</a>
            <a href="#cara-pakai" className={activeNav === 'cara-pakai' ? 'is-active' : ''} data-nav="cara-pakai">Cara pakai</a>
            <a href="#akurasi" className={activeNav === 'akurasi' ? 'is-active' : ''} data-nav="akurasi">Akurasi</a>
          </div>
          <div className="l-actions">
            <button id="btn-landing-mode" className="icon-btn" type="button" aria-label="Ganti ke mode terang">
              <svg className="ic ic-sun" aria-hidden="true"><use href="#i-sun" /></svg>
              <svg className="ic ic-moon" aria-hidden="true"><use href="#i-moon" /></svg>
              <span className="sr-only">Ganti ke mode terang</span>
            </button>
            <button className="outline-btn l-try-btn" type="button" data-go="app">Coba langsung</button>
            <button className="primary-btn" type="button" data-go="auth">Masuk</button>
          </div>
        </nav>

        <div className="l-hero">
          <div className="l-copy">
            <h2>Suara &amp; isyarat jadi musik.</h2>
            <p>Mainkan chord lewat gestur tangan atau suaramu sendiri.</p>
            <div className="l-cta">
              <button className="primary-btn" type="button" data-go="app">Mulai</button>
              <a className="outline-btn l-cta-link" href="#cara-pakai" data-nav="cara-pakai">Cara pakai</a>
            </div>
          </div>
          <div className="l-art">
            <span
              className="mascot hoverable"
              id="hero-bird-mascot"
              data-mood="standby"
              onMouseEnter={() => { birdHoveredRef.current = true; }}
              onMouseLeave={() => { birdHoveredRef.current = false; }}
            >
              <img className="m-standby" src="/assets/vocalsign_bird_standby.svg" alt="Maskot burung VocalSign" />
              <img className="m-grooving" src="/assets/vocalsign_bird_grooving.svg" alt="" />
              <img className="m-diam" src="/assets/vocalsign_bird_mute.svg" alt="" />
            </span>
          </div>
        </div>

        <ul className="l-features" id="fitur">
          <li>
            <a className="feature-card" href="#cara-pakai" data-nav="cara-pakai">
              <svg className="ic" aria-hidden="true"><use href="#i-hand" /></svg>
              <div><b>Gestur ke chord</b><span>Dua tangan di kamera</span></div>
            </a>
          </li>
          <li>
            <button className="feature-card" type="button" data-go="app" data-panel="voice">
              <svg className="ic" aria-hidden="true"><use href="#i-mic" /></svg>
              <div><b>Suara jadi instrumen</b><span>Rekam satu nada saja</span></div>
            </button>
          </li>
          <li id="fitur-instrumen">
            <button className="feature-card" type="button" data-go="app" data-panel="presets">
              <svg className="ic" aria-hidden="true"><use href="#i-wave" /></svg>
              <div><b>Multi-instrumen</b><span>Synth, piano, bass, gitar</span></div>
            </button>
          </li>
        </ul>
      </div>

      {/* ABOUT US */}
      <EqDivider />
      <section className="lp-section lp-section-seamless" id="about" aria-labelledby="about-title">
        <div className="lp-sec-head">
          <span className="lp-eyebrow">About us</span>
          <h2 className="lp-sec-title" id="about-title">Tentang VocalSign</h2>
        </div>
        <div className="about-grid">
          <div className="about-copy-card">
            <div>
              <h3>Musik dari gerakan &amp; suaramu.</h3>
              <p>VocalSign mengubah kamera biasa dan rekaman suaramu menjadi instrumen chord real-time — tanpa keyboard MIDI atau instalasi tambahan.</p>
            </div>
            <div className="about-stats">
              <div className="stat-mini"><strong className="c-left">0 Alat</strong><span>Cukup kamera</span></div>
              <div className="stat-mini"><strong className="c-right">18 Gestur</strong><span>Kiri &amp; kanan</span></div>
              <div className="stat-mini"><strong className="c-ok">60 FPS</strong><span>Langsung bunyi</span></div>
            </div>
          </div>
          <div className="about-visual-card">
            <div className="av-label"><span>Cara VocalSign bekerja</span></div>
            <div className="av-diagram">
              <svg viewBox="0 0 680 154" fill="none" role="img" aria-label="Alur VocalSign: Kamera dan Suara ke VocalSign Engine menjadi Musik Real-Time">
                <rect x="8" y="14" width="172" height="126" rx="14" className="diag-node" />
                <circle cx="62" cy="58" r="20" className="diag-circ-l" />
                <rect x="52" y="51" width="12" height="14" rx="2.5" stroke="var(--left)" strokeWidth="1.8" />
                <path d="M67 54l4 4-4 4" stroke="var(--left)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="126" cy="58" r="20" className="diag-circ-r" />
                <rect x="122" y="47" width="8" height="13" rx="4" stroke="var(--right)" strokeWidth="1.8" />
                <path d="M117 57a9 9 0 0 0 18 0M126 66v4" stroke="var(--right)" strokeWidth="1.8" strokeLinecap="round" />
                <text x="94" y="106" textAnchor="middle" className="diag-title">Kamera &amp; Suara</text>
                <text x="94" y="124" textAnchor="middle" className="diag-sub">Gestur + rekaman vokal</text>

                <path d="M192 77 H236 M236 77 L228 70 M236 77 L228 84" stroke="var(--left)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />

                <rect x="248" y="14" width="184" height="126" rx="14" className="diag-core" />
                <g transform="translate(306, 30)">
                  <rect x="0" y="12" width="6" height="22" rx="3" fill="var(--left)" opacity="0.6" />
                  <rect x="12" y="4" width="6" height="38" rx="3" fill="var(--left)" />
                  <rect x="24" y="14" width="6" height="28" rx="3" fill="var(--ink)" />
                  <rect x="36" y="20" width="6" height="22" rx="3" fill="var(--right)" />
                  <rect x="48" y="8" width="6" height="34" rx="3" fill="var(--right)" />
                  <rect x="60" y="15" width="6" height="18" rx="3" fill="var(--ok)" opacity="0.85" />
                </g>
                <text x="340" y="106" textAnchor="middle" className="diag-title">VocalSign Engine</text>
                <text x="340" y="124" textAnchor="middle" className="diag-sub accent">Deteksi 3D + Autotune C–B</text>

                <path d="M444 77 H488 M488 77 L480 70 M488 77 L480 84" stroke="var(--ok)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />

                <rect x="500" y="14" width="172" height="126" rx="14" className="diag-node" />
                <path d="M532 42 Q546 26 560 42 T588 42 T616 42 T640 42" stroke="var(--ok)" strokeWidth="2.4" strokeLinecap="round" />
                <g transform="translate(534, 54)">
                  <rect x="0" y="0" width="14" height="24" rx="2.5" className="mini-wkey" />
                  <rect x="16" y="0" width="14" height="24" rx="2.5" fill="var(--right)" />
                  <rect x="32" y="0" width="14" height="24" rx="2.5" className="mini-wkey" />
                  <rect x="48" y="0" width="14" height="24" rx="2.5" fill="var(--left)" />
                  <rect x="64" y="0" width="14" height="24" rx="2.5" className="mini-wkey" />
                  <rect x="80" y="0" width="14" height="24" rx="2.5" fill="var(--left)" />
                  <rect x="96" y="0" width="14" height="24" rx="2.5" className="mini-wkey" />
                  <rect x="10" y="0" width="8" height="14" rx="1.5" fill="var(--chord-bg)" />
                  <rect x="26" y="0" width="8" height="14" rx="1.5" fill="var(--chord-bg)" />
                  <rect x="58" y="0" width="8" height="14" rx="1.5" fill="var(--chord-bg)" />
                  <rect x="74" y="0" width="8" height="14" rx="1.5" fill="var(--chord-bg)" />
                </g>
                <text x="586" y="106" textAnchor="middle" className="diag-title">Musik Real-Time</text>
                <text x="586" y="124" textAnchor="middle" className="diag-sub">Chord penuh &amp; filter tone</text>
              </svg>
            </div>
          </div>
        </div>
      </section>

      {/* CARA PAKAI + DAFTAR GESTUR INTERAKTIF */}
      <EqDivider variant="is-amber" />
      <section className="lp-section lp-section-seamless" id="cara-pakai" aria-labelledby="cara-pakai-title">
        <div className="lp-sec-head">
          <span className="lp-eyebrow">Cara pakai</span>
          <h2 className="lp-sec-title" id="cara-pakai-title">Empat langkah singkat</h2>
        </div>

        <StepsFlow />

        <div className="guide-subhead">
          <h3>Daftar gestur &amp; simulasi chord</h3>
        </div>

        <GestureGuide />
      </section>

      {/* AKURASI & EVALUASI MODEL */}
      <EqDivider variant="is-mint" />
      <EvalDashboard />

      {/* ANIMATED MUSICAL FOOTER */}
      <footer className="lp-footer">
        <div className="lp-footer-inner">
          <div className="lp-footer-brand">
            <img src="/assets/logo-icon.png" alt="" width="26" height="26" />
            <span>VocalSign</span>
            <small>Suara &amp; isyarat jadi musik</small>
          </div>
          <svg className="lp-footer-keys" viewBox="0 0 168 30" fill="none" aria-hidden="true">
            <rect x="2" y="2" width="18" height="26" rx="3" className="fk-w fk-arp-1" />
            <rect x="22" y="2" width="18" height="26" rx="3" className="fk-w" />
            <rect x="42" y="2" width="18" height="26" rx="3" className="fk-w fk-arp-2" />
            <rect x="62" y="2" width="18" height="26" rx="3" className="fk-w" />
            <rect x="82" y="2" width="18" height="26" rx="3" className="fk-w fk-arp-3" />
            <rect x="102" y="2" width="18" height="26" rx="3" className="fk-w" />
            <rect x="122" y="2" width="18" height="26" rx="3" className="fk-w fk-arp-4" />
            <rect x="142" y="2" width="18" height="26" rx="3" className="fk-w" />
            <rect x="15" y="2" width="11" height="15" rx="2" className="fk-b" />
            <rect x="35" y="2" width="11" height="15" rx="2" className="fk-b" />
            <rect x="75" y="2" width="11" height="15" rx="2" className="fk-b" />
            <rect x="95" y="2" width="11" height="15" rx="2" className="fk-b" />
            <rect x="115" y="2" width="11" height="15" rx="2" className="fk-b" />
          </svg>
          <button className="outline-btn small" type="button" data-go="app">Buka studio</button>
        </div>
      </footer>
    </section>
  );
}

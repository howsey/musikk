// Screen router: landing -> auth -> menu -> app, plus tutorial.
import { getChordNotes } from './musicTheory.js';
import { getAuthSession } from './api.js';
import { EVAL_CONDITIONS, EVAL_CLASSES, EVAL_DATA } from './evalMetricsData.js';

const $ = (id) => document.getElementById(id);
const root = document.documentElement;
let prev = 'landing';
let spotlightTimer = null;
let toastTimer = null;

export function getPreviousScreen() {
  return prev;
}

export function showToast(message, durationMs = 3200) {
  const el = $('app-toast');
  if (!el || !message) return;
  clearTimeout(toastTimer);
  el.textContent = message;
  el.hidden = false;
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, durationMs);
}

export function go(screen) {
  const signedIn = !!getAuthSession();
  if (screen === 'menu' && !signedIn) screen = 'landing';
  if (root.dataset.screen !== screen) prev = root.dataset.screen || 'landing';
  root.dataset.screen = screen;
  if (screen === 'auth') $('si-email').focus();
  if (screen === 'landing') {
    const landingEl = $('landing');
    if (landingEl) landingEl.scrollTop = 0;
  }
  if (screen === 'tutorial') {
    const tutEl = $('tutorial');
    if (tutEl) tutEl.scrollTop = 0;
  }
  window.scrollTo(0, 0);
}

function spotlightFeature(targetId) {
  const cards = targetId === 'fitur'
    ? Array.from(document.querySelectorAll('#fitur .feature-card'))
    : Array.from(document.querySelectorAll(`#${targetId} .feature-card`));
  document.querySelectorAll('#fitur .feature-card.is-spotlight').forEach((el) => el.classList.remove('is-spotlight'));
  clearTimeout(spotlightTimer);
  const target = $(targetId);
  if (target) {
    target.scrollIntoView({ behavior: root.dataset.reduced ? 'auto' : 'smooth', block: 'nearest' });
  }
  cards.forEach((el) => el.classList.add('is-spotlight'));
  spotlightTimer = setTimeout(() => {
    cards.forEach((el) => el.classList.remove('is-spotlight'));
  }, 1500);
}

document.addEventListener('click', (e) => {
  const scrollTopBtn = e.target.closest('[data-scroll-top]');
  if (scrollTopBtn) {
    const landingEl = $('landing');
    if (landingEl) landingEl.scrollTo({ top: 0, behavior: root.dataset.reduced ? 'auto' : 'smooth' });
    return;
  }
  const spot = e.target.closest('[data-spotlight]');
  if (spot) {
    e.preventDefault();
    spotlightFeature(spot.dataset.spotlight);
    return;
  }
  const navLink = e.target.closest('[data-nav]');
  if (navLink) {
    e.preventDefault();
    const secId = navLink.dataset.nav;
    const landingEl = $('landing');
    if (root.dataset.screen !== 'landing') go('landing');
    if (secId === 'home') {
      if (landingEl) landingEl.scrollTo({ top: 0, behavior: root.dataset.reduced ? 'auto' : 'smooth' });
    } else {
      const targetSec = $(secId);
      if (targetSec) targetSec.scrollIntoView({ behavior: root.dataset.reduced ? 'auto' : 'smooth', block: 'start' });
    }
    setActiveNav(secId);
    return;
  }
  const to = e.target.closest('[data-go]');
  if (to) {
    const panel = to.dataset.panel;
    go(to.dataset.go);
    if (panel) {
      requestAnimationFrame(() => {
        window.dispatchEvent(new CustomEvent('vocalsign:open-panel', { detail: panel }));
      });
    }
    return;
  }
  if (e.target.closest('[data-back]')) {
    const current = root.dataset.screen;
    const fallback = current === 'auth' || current === 'tutorial' ? 'landing' : prev;
    go(prev === current ? fallback : prev);
  }
});

// Animated Musical Soundwave + Curved Staff Ribbon for the Landing Page Hero
const NS = 'http://www.w3.org/2000/svg';
const landing = $('landing');
const waveSvg = $('hero-wave-svg');
const heroBird = $('hero-bird-mascot');

function setActiveNav(secId) {
  document.querySelectorAll('#landing-nav-links [data-nav]').forEach((el) => {
    el.classList.toggle('is-active', el.dataset.nav === secId);
  });
}

if (landing) {
  const secIds = ['home', 'about', 'cara-pakai', 'akurasi'];
  landing.addEventListener('scroll', () => {
    const scrollTop = landing.scrollTop + 140;
    let current = 'home';
    for (const id of secIds) {
      const sec = $(id);
      if (sec && sec.offsetTop <= scrollTop) current = id;
    }
    setActiveNav(current);
  }, { passive: true });
}

function makeSvgEl(tag, attrs = {}) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
}

let birdHovered = false;
let hoverEnergy = 0;
if (heroBird) {
  heroBird.addEventListener('mouseenter', () => { birdHovered = true; });
  heroBird.addEventListener('mouseleave', () => { birdHovered = false; });
}

let renderMusicalWaves = () => {};
if (waveSvg) {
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

  // 5 subtle musical staff curves
  const staffPaths = Array.from({ length: 5 }, () => {
    const p = makeSvgEl('path', { fill: 'none', stroke: 'url(#vs-mw-staff)', 'stroke-width': '1.05' });
    waveSvg.appendChild(p);
    return p;
  });

  const waveFillPath = makeSvgEl('path', { fill: 'url(#vs-mw-fill)' });
  const mainWavePath = makeSvgEl('path', { fill: 'none', stroke: 'url(#vs-mw-main)', 'stroke-width': '2.8', 'stroke-linecap': 'round' });
  const amberWavePath = makeSvgEl('path', { fill: 'none', stroke: 'url(#vs-mw-amber)', 'stroke-width': '2.1', 'stroke-linecap': 'round' });
  waveSvg.append(waveFillPath, mainWavePath, amberWavePath);

  // 3 glowing beat nodes riding the live waves
  const node1Ring = makeSvgEl('circle', { r: '10', fill: 'none', stroke: '#97AFFD', 'stroke-opacity': '0.34', 'stroke-width': '1.5' });
  const node1Dot = makeSvgEl('circle', { r: '4.5', fill: '#97AFFD' });
  const node2Ring = makeSvgEl('circle', { r: '12', fill: 'none', stroke: '#FF9F43', 'stroke-opacity': '0.32', 'stroke-width': '1.5' });
  const node2Dot = makeSvgEl('circle', { r: '5', fill: '#FF9F43' });
  const node3Dot = makeSvgEl('circle', { r: '3.6', fill: '#3ECF8E' });

  // Floating eighth-note motif bobbing above the wave crest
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
    return base
      + Math.sin(x * 0.0092 - phase * 1.45) * 34 * env * ampScale
      + Math.sin(x * 0.0195 + phase * 0.9) * 11 * env * ampScale;
  };

  const sampleAmberY = (x, phase, ampScale) => {
    const u = Math.max(0, Math.min(1, (x - 240) / 1200));
    const base = 412 - u * 136 + Math.sin(u * Math.PI) * 14;
    const env = Math.pow(Math.sin(u * Math.PI), 0.8);
    return base
      + Math.cos(x * 0.0085 - phase * 1.15 + 1.2) * 28 * env * ampScale
      + Math.sin(x * 0.017 - phase * 1.6) * 9 * env * ampScale;
  };

  let wavePhase = 0;
  let prevFrameSec = 0;
  renderMusicalWaves = (tSec) => {
    const dt = prevFrameSec ? Math.min(0.05, Math.max(0, tSec - prevFrameSec)) : 0.016;
    prevFrameSec = tSec;
    hoverEnergy += ((birdHovered ? 1 : 0) - hoverEnergy) * Math.min(1, dt * 6);
    wavePhase += dt * (1.15 + hoverEnergy * 0.95);
    const ampScale = 1 + hoverEnergy * 0.34;

    // 5 staff lines gently breathing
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

    // Main harmonic sine wave + area fill
    let dMain = '';
    for (let x = 160; x <= 1440; x += 20) {
      const y = sampleMainY(x, wavePhase, ampScale);
      dMain += x === 160 ? `M${x} ${y.toFixed(1)}` : `L${x} ${y.toFixed(1)}`;
    }
    mainWavePath.setAttribute('d', dMain);
    waveFillPath.setAttribute('d', `${dMain}L1440 500L160 500Z`);

    // Secondary amber counter-harmonic wave
    let dAmber = '';
    for (let x = 240; x <= 1440; x += 20) {
      const y = sampleAmberY(x, wavePhase, ampScale);
      dAmber += x === 240 ? `M${x} ${y.toFixed(1)}` : `L${x} ${y.toFixed(1)}`;
    }
    amberWavePath.setAttribute('d', dAmber);

    // Beat nodes ride the live curves smoothly
    const x1 = 670, y1 = sampleMainY(x1, wavePhase, ampScale);
    const x2 = 890, y2 = sampleMainY(x2, wavePhase, ampScale);
    const x3 = 786, y3 = sampleAmberY(x3, wavePhase, ampScale);
    const pulse = 1 + 0.16 * Math.sin(wavePhase * 3.2);
    node1Dot.setAttribute('cx', x1); node1Dot.setAttribute('cy', y1.toFixed(1));
    node1Ring.setAttribute('cx', x1); node1Ring.setAttribute('cy', y1.toFixed(1)); node1Ring.setAttribute('r', (9.5 * pulse).toFixed(1));
    node2Dot.setAttribute('cx', x2); node2Dot.setAttribute('cy', y2.toFixed(1));
    node2Ring.setAttribute('cx', x2); node2Ring.setAttribute('cy', y2.toFixed(1)); node2Ring.setAttribute('r', (11.5 * pulse).toFixed(1));
    node3Dot.setAttribute('cx', x3); node3Dot.setAttribute('cy', y3.toFixed(1));

    const noteY = Math.min(y1, y2) - 42 + Math.sin(wavePhase * 2.1) * 7;
    const noteRot = Math.sin(wavePhase * 1.8) * (4 + hoverEnergy * 5);
    noteGroup.setAttribute('transform', `translate(806, ${noteY.toFixed(1)}) rotate(${noteRot.toFixed(1)} 10 12)`);
  };

  renderMusicalWaves(0);
}

const reducedMotionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
(function loop(ts) {
  if (!document.hidden && root.dataset.screen === 'landing' && !root.dataset.reduced && !reducedMotionMq.matches) {
    renderMusicalWaves(ts / 1000);
  }
  requestAnimationFrame(loop);
})(0);

// Interactive Visual Tutorial (matches exact v3 gestureDetector.js model)
const TUT_LEFT = [
  { root: 'C', label: 'Telunjuk', hint: '1 jari telunjuk', fingers: [0, 1, 0, 0, 0] },
  { root: 'D', label: 'Telunjuk + Tengah', hint: '2 jari bersebelahan', fingers: [0, 1, 1, 0, 0] },
  { root: 'E', label: '3 Jari Tengah', hint: 'Telunjuk, tengah, manis', fingers: [0, 1, 1, 1, 0] },
  { root: 'F', label: '4 Jari (Tanpa Jempol)', hint: 'Semua jari kecuali jempol', fingers: [0, 1, 1, 1, 1] },
  { root: 'G', label: '5 Jari Terbuka', hint: 'Buka seluruh jari', fingers: [1, 1, 1, 1, 1] },
  { root: 'A', label: 'Jempol Saja', hint: 'Angkat ibu jari saja', fingers: [1, 0, 0, 0, 0] },
  { root: 'B', label: 'Jempol + Telunjuk', hint: 'Bentuk huruf L', fingers: [1, 1, 0, 0, 0] }
];

const TUT_RIGHT_CHORDS = [
  { id: 'Major', badge: 'Major', label: 'Telunjuk', hint: 'Chord mayor cerah', quality: 'Major', isSharp: false, fingers: [0, 1, 0, 0, 0] },
  { id: 'Minor', badge: 'Minor', label: 'Telunjuk + Tengah', hint: 'Chord minor lembut', quality: 'Minor', isSharp: false, fingers: [0, 1, 1, 0, 0] },
  { id: 'Dom7', badge: 'Dom7', label: '3 Jari', hint: 'Dominant 7 (blues/jazz)', quality: 'Dom7', isSharp: false, fingers: [0, 1, 1, 1, 0] },
  { id: 'Maj7', badge: 'Maj7', label: '4 Jari (Tanpa Jempol)', hint: 'Major 7 hangat & dreamy', quality: 'Maj7', isSharp: false, fingers: [0, 1, 1, 1, 1] },
  { id: 'Min7', badge: 'Min7', label: '5 Jari Terbuka', hint: 'Minor 7 neo-soul', quality: 'Min7', isSharp: false, fingers: [1, 1, 1, 1, 1] },
  { id: 'SharpMaj', badge: '♯ Maj', label: 'Jempol + Telunjuk', hint: 'Naik ½ nada + Major', quality: 'Major', isSharp: true, fingers: [1, 1, 0, 0, 0] },
  { id: 'SharpMin', badge: '♯ Min', label: 'Jempol + 2 Jari', hint: 'Naik ½ nada + Minor', quality: 'Minor', isSharp: true, fingers: [1, 1, 1, 0, 0] },
  { id: 'Sus4', badge: 'Sus4', label: 'Shaka (Jempol + Kelingking)', hint: 'Chord gantung dramatis', quality: 'Sus4', isSharp: false, fingers: [1, 0, 0, 0, 1] }
];

const TUT_RIGHT_CONTROLS = [
  { id: 'REST', badge: 'Diam', label: 'Kepalan Tangan', hint: 'Hentikan / mute suara', kind: 'mute', fingers: [0, 0, 0, 0, 0] },
  { id: 'OctUp', badge: 'Oct +1', label: 'Jempol ke Atas (👍)', hint: 'Naikkan oktaf (+1)', kind: 'octUp', fingers: [1, 0, 0, 0, 0] },
  { id: 'OctDown', badge: 'Oct −1', label: 'Jempol ke Bawah (👎)', hint: 'Turunkan oktaf (−1)', kind: 'octDown', fingers: [1, 0, 0, 0, 0] }
];

// Unified Interactive Visual Gesture Guide (used in both Landing #cara-pakai & Panduan #tutorial)
function mountGestureGuide({
  leftGridId,
  rightGridId,
  rootId,
  leftDescId,
  qualId,
  rightDescId,
  chordId,
  notesId,
  resultBoxId
}) {
  const leftGrid = $(leftGridId);
  const rightGrid = $(rightGridId);
  if (!leftGrid || !rightGrid) return;

  const shortLeft = ['1 jari', '2 jari', '3 jari', '4 jari', '5 jari', 'Jempol', 'J+T'];
  const shortRight = ['1 jari', '2 jari', '3 jari', '4 jari', '5 jari', 'J+1', 'J+2', 'Shaka'];
  let selL = TUT_LEFT[4]; // G
  let selR = TUT_RIGHT_CHORDS[3]; // Maj7
  let oct = 3;

  const makeBars = (fingers, cls) =>
    `<div class="fbars" aria-hidden="true">${fingers.map((on) => `<span class="fb${on ? ` ${cls}` : ''}"></span>`).join('')}</div>`;

  function updateSim() {
    const rEl = $(rootId);
    const ldEl = $(leftDescId);
    const qEl = $(qualId);
    const rdEl = $(rightDescId);
    const cEl = $(chordId);
    const nEl = $(notesId);
    const box = $(resultBoxId);
    if (!rEl || !box) return;

    rEl.textContent = selL.root;
    ldEl.textContent = shortLeft[TUT_LEFT.indexOf(selL)] || selL.label;
    qEl.textContent = selR.badge;
    rdEl.textContent = selR.short || selR.label;

    if (selR.kind === 'mute') {
      box.classList.add('is-muted');
      cEl.textContent = 'Diam';
      nEl.textContent = 'Suara berhenti';
      return;
    }
    box.classList.remove('is-muted');
    if (selR.kind === 'oct') {
      cEl.textContent = `Oct ${oct}`;
      nEl.textContent = 'Jempol atas (+1) · bawah (−1)';
      return;
    }
    const info = getChordNotes(selL.root, selR.isSharp, selR.quality, oct);
    cEl.textContent = info.chordName.replace('#', '♯');
    const voicing = info.notes.slice(1).map((n) => n.replace(/\d+$/, '').replace('#', '♯'));
    nEl.textContent = voicing.join(' · ');
  }

  const lTiles = [];
  TUT_LEFT.forEach((item, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `g-tile${item === selL ? ' active-l' : ''}`;
    btn.innerHTML = `<strong>${item.root}</strong>${makeBars(item.fingers, 'l')}<small>${shortLeft[i]}</small>`;
    btn.addEventListener('click', () => {
      selL = item;
      lTiles.forEach((b) => b.classList.toggle('active-l', b === btn));
      updateSim();
    });
    lTiles.push(btn);
    leftGrid.appendChild(btn);
  });
  const neutralTile = document.createElement('div');
  neutralTile.className = 'g-tile is-neutral';
  neutralTile.innerHTML = `<strong>—</strong>${makeBars([0, 0, 0, 0, 0], 'l')}<small>Netral</small>`;
  leftGrid.appendChild(neutralTile);

  const rTiles = [];
  TUT_RIGHT_CHORDS.forEach((item, i) => {
    const entry = { ...item, short: shortRight[i] };
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `g-tile is-right${item.id === selR.id ? ' active-r' : ''}`;
    btn.innerHTML = `<strong>${item.badge}</strong>${makeBars(item.fingers, 'r')}<small>${shortRight[i]}</small>`;
    btn.addEventListener('click', () => {
      selR = entry;
      rTiles.forEach((b) => b.classList.toggle('active-r', b === btn));
      updateSim();
    });
    rTiles.push(btn);
    rightGrid.appendChild(btn);
  });

  const muteBtn = document.createElement('button');
  muteBtn.type = 'button';
  muteBtn.className = 'g-tile is-right is-mute span-2';
  muteBtn.innerHTML = `<strong>Diam (Mute)</strong><small>Kepalan kanan</small>`;
  muteBtn.addEventListener('click', () => {
    selR = { badge: 'Diam', short: 'Kepalan', kind: 'mute' };
    rTiles.forEach((b) => b.classList.toggle('active-r', b === muteBtn));
    updateSim();
  });
  rTiles.push(muteBtn);
  rightGrid.appendChild(muteBtn);

  const octBtn = document.createElement('button');
  octBtn.type = 'button';
  octBtn.className = 'g-tile is-right is-oct span-2';
  octBtn.innerHTML = `<strong>Oct +1 / −1</strong><small>Jempol ↑ / ↓</small>`;
  octBtn.addEventListener('click', () => {
    oct = oct >= 4 ? 2 : oct + 1;
    selR = { badge: `Oct ${oct}`, short: 'Jempol ↑/↓', kind: 'oct' };
    rTiles.forEach((b) => b.classList.toggle('active-r', b === octBtn));
    updateSim();
  });
  rTiles.push(octBtn);
  rightGrid.appendChild(octBtn);

  updateSim();
}

mountGestureGuide({
  leftGridId: 'lp-left-grid',
  rightGridId: 'lp-right-grid',
  rootId: 'lp-sim-root',
  leftDescId: 'lp-sim-left-desc',
  qualId: 'lp-sim-qual',
  rightDescId: 'lp-sim-right-desc',
  chordId: 'lp-sim-chord',
  notesId: 'lp-sim-notes',
  resultBoxId: 'lp-sim-result-box'
});

mountGestureGuide({
  leftGridId: 'tut-left-list',
  rightGridId: 'tut-right-grid',
  rootId: 'tut-sim-root',
  leftDescId: 'tut-sim-left-desc',
  qualId: 'tut-sim-qual',
  rightDescId: 'tut-sim-right-desc',
  chordId: 'tut-sim-chord',
  notesId: 'tut-sim-notes',
  resultBoxId: 'tut-sim-result-box'
});

// Interactive 6-Metric Evaluation Dashboard on Landing Page (#akurasi — averaged across all 4 conditions)
(function mountEvalDashboard() {
  const cmGrid = $('eval-cm-grid');
  const trendSvg = $('eval-trend-svg');
  if (!cmGrid || !trendSvg) return;

  const valAcc = $('eval-val-acc');
  const valPrec = $('eval-val-prec');
  const valRec = $('eval-val-rec');
  const valF1 = $('eval-val-f1');
  const valLoss = $('eval-val-loss');
  const barAcc = $('eval-bar-acc');
  const barPrec = $('eval-bar-prec');
  const barRec = $('eval-bar-rec');
  const barF1 = $('eval-bar-f1');
  const barLoss = $('eval-bar-loss');
  const cmPill = $('eval-cm-pill');
  const avgPill = $('eval-avg-pill');
  const cmInspect = $('eval-cm-inspect');
  const cmPanel = cmGrid.closest('.eval-cm-panel');
  const trendPanel = trendSvg.closest('.eval-trend-panel');
  const handTabs = Array.from(document.querySelectorAll('[data-eval-hand]'));

  let activeHand = 'left';
  const defaultInspect = 'Arahkan ke kotak untuk lihat detail kelas';

  function getAggregatedHand(hand) {
    const conds = EVAL_CONDITIONS.map((c) => EVAL_DATA.conditions[c.key][hand]);
    const nCond = conds.length;
    const avg = (k) => conds.reduce((s, d) => s + d[k], 0) / nCond;
    const rows = conds[0].cm.length;
    const cols = conds[0].cm[0].length;
    const cmSum = Array.from({ length: rows }, (_, r) =>
      Array.from({ length: cols }, (_, c) => conds.reduce((s, d) => s + d.cm[r][c], 0))
    );
    const perClassAcc = cmSum.map((row, r) => {
      const tot = row.reduce((a, b) => a + b, 0) || 1;
      return (row[r] / tot) * 100;
    });
    return {
      accuracy: avg('accuracy'),
      precision: avg('precision'),
      recall: avg('recall'),
      f1: avg('f1'),
      loss: avg('loss'),
      cm: cmSum,
      perClassAcc
    };
  }

  function renderConfusionMatrix(cm, hand) {
    const labels = EVAL_CLASSES[hand];
    const cols = [...labels, 'OOD'];
    const isRight = hand === 'right';
    const accent = isRight ? 'var(--right)' : 'var(--left)';
    const errAccent = isRight ? 'var(--off)' : 'var(--right)';

    cmGrid.classList.toggle('is-right', isRight);
    cmGrid.style.gridTemplateColumns = `42px repeat(${cols.length}, minmax(0, 1fr))`;
    cmGrid.innerHTML = '';

    const corner = document.createElement('span');
    corner.className = 'cm-hdr row-lbl';
    corner.textContent = 'Asli';
    cmGrid.appendChild(corner);

    cols.forEach((col, ci) => {
      const h = document.createElement('span');
      h.className = `cm-hdr${ci === cols.length - 1 ? ' ood-lbl' : ''}`;
      h.textContent = col;
      cmGrid.appendChild(h);
    });

    cm.forEach((row, ri) => {
      const rowTot = row.reduce((a, b) => a + b, 0) || 1;
      const rl = document.createElement('span');
      rl.className = 'cm-hdr row-lbl';
      rl.textContent = labels[ri];
      cmGrid.appendChild(rl);

      row.forEach((cnt, ci) => {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'cm-cell';
        const isDiag = ri === ci;
        const pct = (cnt / rowTot) * 100;

        if (isDiag && cnt > 0) {
          cell.classList.add('is-diag');
          const mix = Math.round(52 + Math.min(48, (pct / 100) * 48));
          cell.style.background = `color-mix(in srgb, ${accent} ${mix}%, var(--panel))`;
          cell.textContent = String(cnt);
        } else if (cnt > 0) {
          cell.classList.add('is-err');
          const mix = Math.round(18 + Math.min(54, (cnt / 140) * 54));
          cell.style.background = `color-mix(in srgb, ${errAccent} ${mix}%, var(--panel))`;
          cell.textContent = String(cnt);
        } else {
          cell.textContent = '·';
        }

        const detailHtml = `Asli <strong>${labels[ri]}</strong> → Prediksi <strong>${cols[ci]}</strong> · <strong>${cnt}</strong>/${rowTot} (${pct.toFixed(1)}%)`;
        cell.addEventListener('mouseenter', () => { cmInspect.innerHTML = detailHtml; });
        cell.addEventListener('focus', () => { cmInspect.innerHTML = detailHtml; });
        cell.addEventListener('mouseleave', () => { cmInspect.textContent = defaultInspect; });
        cell.addEventListener('blur', () => { cmInspect.textContent = defaultInspect; });
        cmGrid.appendChild(cell);
      });
    });

    cmInspect.textContent = defaultInspect;
    if (cmPill) {
      cmPill.textContent = `${labels.length} × ${cols.length} · ${isRight ? 'Tangan Kanan' : 'Tangan Kiri'}`;
      cmPill.classList.toggle('is-right', isRight);
    }
    if (cmPanel) cmPanel.classList.toggle('is-right', isRight);
  }

  function renderPerClassChart(agg, hand) {
    const labels = EVAL_CLASSES[hand];
    const isRight = hand === 'right';
    const barColor = isRight ? 'var(--right)' : 'var(--left)';
    if (trendPanel) trendPanel.classList.toggle('is-right', isRight);
    if (avgPill) {
      avgPill.textContent = `Akurasi ${agg.accuracy.toFixed(1)}%`;
      avgPill.classList.toggle('is-right', isRight);
    }

    const leftX = 46;
    const rightX = 524;
    const topY = 24;
    const botY = 186;
    const minVal = 75;
    const valToY = (v) => botY - ((Math.max(minVal, Math.min(100, v)) - minVal) / (100 - minVal)) * (botY - topY);

    const n = labels.length;
    const slotW = (rightX - leftX) / n;
    const barW = Math.min(34, slotW * 0.56);
    const y90 = valToY(90);
    const y80 = valToY(80);
    const yAvg = valToY(agg.accuracy);

    trendSvg.innerHTML = `
      <line x1="${leftX}" y1="${topY}" x2="${rightX}" y2="${topY}" class="c-grid"/>
      <text x="${leftX - 8}" y="${topY + 4}" text-anchor="end" class="c-axis">100%</text>
      <line x1="${leftX}" y1="${y90.toFixed(1)}" x2="${rightX}" y2="${y90.toFixed(1)}" stroke="var(--ok)" stroke-opacity="0.48" stroke-width="1.2" stroke-dasharray="4 4"/>
      <text x="${leftX - 8}" y="${(y90 + 4).toFixed(1)}" text-anchor="end" class="c-axis-ok">90%</text>
      <line x1="${leftX}" y1="${y80.toFixed(1)}" x2="${rightX}" y2="${y80.toFixed(1)}" class="c-grid"/>
      <text x="${leftX - 8}" y="${(y80 + 4).toFixed(1)}" text-anchor="end" class="c-axis">80%</text>
      <line x1="${leftX}" y1="${botY}" x2="${rightX}" y2="${botY}" class="c-grid"/>

      ${agg.perClassAcc.map((acc, i) => {
        const cx = leftX + slotW * (i + 0.5);
        const y = valToY(acc);
        const h = Math.max(4, botY - y);
        return `
          <g>
            <rect x="${(cx - barW / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="6"
              fill="${barColor}" fill-opacity="0.82"/>
            <text x="${cx.toFixed(1)}" y="${(y - 6).toFixed(1)}" text-anchor="middle" class="c-val" style="font-size:${isRight ? '9.5px' : '11px'}">${acc.toFixed(0)}%</text>
            <text x="${cx.toFixed(1)}" y="${botY + 18}" text-anchor="middle" class="c-xlab" style="font-size:${isRight ? '10.5px' : '12px'}">${labels[i]}</text>
          </g>
        `;
      }).join('')}

      <line x1="${leftX}" y1="${yAvg.toFixed(1)}" x2="${rightX}" y2="${yAvg.toFixed(1)}" stroke="${barColor}" stroke-opacity="0.7" stroke-width="1.4" stroke-dasharray="3 3"/>
    `;
  }

  function renderAll() {
    const agg = getAggregatedHand(activeHand);
    const isRight = activeHand === 'right';

    handTabs.forEach((b) => {
      const on = b.dataset.evalHand === activeHand;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });

    valAcc.textContent = `${agg.accuracy.toFixed(2)}%`;
    valPrec.textContent = `${agg.precision.toFixed(2)}%`;
    valRec.textContent = `${agg.recall.toFixed(2)}%`;
    valF1.textContent = `${agg.f1.toFixed(2)}%`;
    valLoss.textContent = agg.loss.toFixed(4);

    barAcc.style.width = `${agg.accuracy.toFixed(2)}%`;
    barPrec.style.width = `${agg.precision.toFixed(2)}%`;
    barRec.style.width = `${agg.recall.toFixed(2)}%`;
    barF1.style.width = `${agg.f1.toFixed(2)}%`;
    barLoss.style.width = `${Math.max(8, Math.min(100, (agg.loss / 0.56) * 100)).toFixed(1)}%`;

    [barAcc, barPrec, barRec].forEach((el) => el.classList.toggle('is-right', isRight));

    renderConfusionMatrix(agg.cm, activeHand);
    renderPerClassChart(agg, activeHand);
  }

  handTabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeHand = btn.dataset.evalHand;
      renderAll();
    });
  });

  renderAll();
})();

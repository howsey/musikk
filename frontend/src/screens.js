// Screen router: landing -> auth -> menu -> app, plus tutorial.
import { getChordNotes } from './musicTheory.js';
import { getAuthSession } from './api.js';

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
    requestAnimationFrame(() => updateContourLayout());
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

// Dual unclipped organic topographic contour waves for the landing page
const NS = 'http://www.w3.org/2000/svg';
const landing = $('landing');
const contour = $('contour');
const heroArt = document.querySelector('#landing .l-art');
const heroCopy = document.querySelector('#landing .l-copy');
const heroMascot = document.querySelector('#landing .l-art .mascot');

function makeSvgEl(tag, attrs = {}) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
}

// Smooth directional gradients (luminous foreground arc fading softly into the dark backdrop)
const defs = makeSvgEl('defs');
const grad1 = makeSvgEl('linearGradient', { id: 'vs-wave-grad-1', x1: '5%', y1: '15%', x2: '95%', y2: '85%' });
grad1.append(
  makeSvgEl('stop', { offset: '0%', 'stop-color': '#5E72B8', 'stop-opacity': '0.16' }),
  makeSvgEl('stop', { offset: '42%', 'stop-color': '#B69BFF', 'stop-opacity': '0.68' }),
  makeSvgEl('stop', { offset: '78%', 'stop-color': '#97AFFD', 'stop-opacity': '0.95' }),
  makeSvgEl('stop', { offset: '100%', 'stop-color': '#FF9F43', 'stop-opacity': '0.72' })
);
const grad2 = makeSvgEl('linearGradient', { id: 'vs-wave-grad-2', x1: '0%', y1: '0%', x2: '100%', y2: '100%' });
grad2.append(
  makeSvgEl('stop', { offset: '0%', 'stop-color': '#FF9F43', 'stop-opacity': '0.62' }),
  makeSvgEl('stop', { offset: '45%', 'stop-color': '#97AFFD', 'stop-opacity': '0.88' }),
  makeSvgEl('stop', { offset: '82%', 'stop-color': '#8A84F5', 'stop-opacity': '0.46' }),
  makeSvgEl('stop', { offset: '100%', 'stop-color': '#5E72B8', 'stop-opacity': '0.14' })
);
defs.append(grad1, grad2);
contour.appendChild(defs);

function createCluster(count, strokeUrl, maxOpacity, baseWidth) {
  const g = makeSvgEl('g');
  const paths = Array.from({ length: count }, (_, i) => {
    const u = i / (count - 1);
    // Crisp mid-outer rings with smooth dissolve at outermost boundary
    const fade = 0.32 + 0.68 * Math.sin(Math.pow(u, 0.85) * Math.PI * 0.9 + 0.16);
    const opacity = (maxOpacity * fade).toFixed(3);
    const width = (baseWidth * (0.72 + 0.42 * u * (1 - u * 0.35))).toFixed(2);
    const p = makeSvgEl('path', {
      fill: 'none',
      stroke: strokeUrl,
      'stroke-opacity': opacity,
      'stroke-width': width,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    });
    g.appendChild(p);
    return p;
  });
  contour.appendChild(g);
  return paths;
}

const primaryRings = createCluster(15, 'url(#vs-wave-grad-1)', 0.78, 1.55);
const secondaryRings = createCluster(13, 'url(#vs-wave-grad-2)', 0.64, 1.45);

// Viewport-locked layout (never reads scrollHeight, preventing any phantom scroll growth)
const layout = {
  w: 1280,
  h: 720,
  c1: { x: 690, y: 315, minR: 26, maxR: 205, shiftX: -26, shiftY: -18 },
  c2: { x: 990, y: 505, minR: 22, maxR: 155, shiftX: -18, shiftY: 14 }
};

function updateContourLayout() {
  if (!landing || !contour) return;
  const w = landing.clientWidth || window.innerWidth || 1280;
  const h = landing.clientHeight || window.innerHeight || 720;
  if (w === 0 || h === 0) return;

  contour.setAttribute('viewBox', `0 0 ${w} ${h}`);

  const lRect = landing.getBoundingClientRect();

  // Measure bird mascot and hero copy in viewport coordinates
  let birdLeft = w * 0.74;
  let birdCenterX = w * 0.82;
  let birdTop = h * 0.22;
  let birdCenterY = h * 0.39;
  let birdBottom = h * 0.55;
  const birdEl = heroMascot || heroArt;
  if (birdEl) {
    const bRect = birdEl.getBoundingClientRect();
    if (bRect.width > 0 && bRect.height > 0) {
      birdLeft = bRect.left - lRect.left;
      birdCenterX = birdLeft + bRect.width * 0.5;
      birdTop = bRect.top - lRect.top;
      birdCenterY = birdTop + bRect.height * 0.5;
      birdBottom = birdTop + bRect.height;
    }
  }

  let copyRight = w * 0.42;
  if (heroCopy) {
    const cRect = heroCopy.getBoundingClientRect();
    if (cRect.width > 0) copyRight = cRect.right - lRect.left;
  }

  // Max radial bulge from smooth organic harmonics (1.16) * stretch (1.10) * breathe (1.02) ~= 1.30
  const margin = 16;
  const bulge = 1.30;
  const isCompact = w <= 800;

  let c1x, c1y, maxR1, c2x, c2y, maxR2;
  if (!isCompact) {
    // Cluster 1: sculptural centerpiece in the open lane between headline and bird (uncovered!)
    const laneCenter = copyRight + (birdLeft - copyRight) * 0.52;
    c1x = Math.min(birdLeft - Math.min(w * 0.085, 110), Math.max(w * 0.49, laneCenter));
    c1y = Math.max(margin + 150, Math.min(h * 0.46, birdCenterY + 10));
    const avail1 = Math.max(0, Math.min(c1x - margin, w - c1x - margin, c1y - margin, h - c1y - margin));
    maxR1 = Math.max(54, Math.min(avail1 / bulge, Math.min(w, h) * 0.30));

    // Cluster 2: lower-right directly underneath/beside the bird (vortex visible, only top edge frames bird)
    c2x = Math.min(w - margin - 130, Math.max(c1x + maxR1 * 0.92, birdCenterX - Math.min(w * 0.02, 24)));
    c2y = Math.min(h - margin - 115, Math.max(birdBottom + 24, h * 0.69));
    const avail2 = Math.max(0, Math.min(c2x - margin, w - c2x - margin, c2y - margin, h - c2y - margin));
    maxR2 = Math.max(46, Math.min(avail2 / bulge, maxR1 * 0.78));
  } else {
    // Mobile: frame top-left and bottom-right of bird without clipping
    c1x = w * 0.24;
    c1y = Math.max(margin + 90, birdTop + 12);
    const avail1 = Math.max(0, Math.min(c1x - margin, w - c1x - margin, c1y - margin, h - c1y - margin));
    maxR1 = Math.max(42, Math.min(avail1 / bulge, w * 0.27));

    c2x = w * 0.78;
    c2y = Math.min(h - margin - 90, birdBottom + 36);
    const avail2 = Math.max(0, Math.min(c2x - margin, w - c2x - margin, c2y - margin, h - c2y - margin));
    maxR2 = Math.max(38, Math.min(avail2 / bulge, maxR1 * 0.86));
  }

  layout.w = w;
  layout.h = h;
  layout.c1 = { x: c1x, y: c1y, minR: maxR1 * 0.14, maxR: maxR1, shiftX: -maxR1 * 0.13, shiftY: -maxR1 * 0.09 };
  layout.c2 = { x: c2x, y: c2y, minR: maxR2 * 0.14, maxR: maxR2, shiftX: -maxR2 * 0.12, shiftY: maxR2 * 0.08 };

  renderContours(lastTime);
}

// Closed smooth midpoint quadratic Bezier path builder with subtle 3D eccentric topographic depth
function buildSmoothLoop(cx, cy, r, stretchX, stretchY, rot, phase, ringIdx, seed) {
  const N = 52;
  const pts = new Array(N);
  const cosR = Math.cos(rot);
  const sinR = Math.sin(rot);

  for (let a = 0; a < N; a++) {
    const th = (a / N) * Math.PI * 2;
    const harmonic =
      1 +
      0.095 * Math.sin(3 * th + ringIdx * 0.20 + phase + seed) +
      0.048 * Math.sin(5 * th - ringIdx * 0.14 - phase * 1.1 + seed * 1.6) +
      0.032 * Math.cos(2 * th + ringIdx * 0.10 + phase * 0.5);
    const lx = r * harmonic * stretchX * Math.cos(th);
    const ly = r * harmonic * stretchY * Math.sin(th);
    pts[a] = [
      cx + lx * cosR - ly * sinR,
      cy + lx * sinR + ly * cosR
    ];
  }

  const firstMidX = (pts[N - 1][0] + pts[0][0]) * 0.5;
  const firstMidY = (pts[N - 1][1] + pts[0][1]) * 0.5;
  let d = `M${firstMidX.toFixed(1)} ${firstMidY.toFixed(1)}`;
  for (let i = 0; i < N; i++) {
    const p = pts[i];
    const next = pts[(i + 1) % N];
    const mx = (p[0] + next[0]) * 0.5;
    const my = (p[1] + next[1]) * 0.5;
    d += `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  return d + 'Z';
}

let lastTime = 0;
function renderContours(t) {
  lastTime = t;
  const p1 = t * 0.16;
  const p2 = -t * 0.13 + 1.5;

  const { c1, c2 } = layout;
  primaryRings.forEach((path, i) => {
    const u = i / (primaryRings.length - 1);
    const ecc = 1 - u;
    const breathe = 1 + 0.016 * Math.sin(t * 0.5 + i * 0.24);
    const r = (c1.minR + (c1.maxR - c1.minR) * Math.pow(u, 1.03)) * breathe;
    const cx = c1.x + c1.shiftX * ecc;
    const cy = c1.y + c1.shiftY * ecc;
    path.setAttribute('d', buildSmoothLoop(cx, cy, r, 0.94, 1.08, -0.18, p1, i, 0));
  });

  secondaryRings.forEach((path, i) => {
    const u = i / (secondaryRings.length - 1);
    const ecc = 1 - u;
    const breathe = 1 + 0.018 * Math.sin(t * 0.42 + i * 0.28 + 2.0);
    const r = (c2.minR + (c2.maxR - c2.minR) * Math.pow(u, 1.04)) * breathe;
    const cx = c2.x + c2.shiftX * ecc;
    const cy = c2.y + c2.shiftY * ecc;
    path.setAttribute('d', buildSmoothLoop(cx, cy, r, 1.10, 0.88, 0.26, p2, i, 2.4));
  });
}

if (typeof ResizeObserver !== 'undefined' && landing) {
  const ro = new ResizeObserver(() => updateContourLayout());
  ro.observe(landing);
  if (heroArt) ro.observe(heroArt);
} else {
  window.addEventListener('resize', updateContourLayout);
}
updateContourLayout();

const reducedMotionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
(function loop(ts) {
  if (!document.hidden && root.dataset.screen === 'landing' && !root.dataset.reduced && !reducedMotionMq.matches) {
    renderContours(ts / 1000);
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

function renderFingerGlyph(fingers, extraClass = '') {
  const bars = fingers.map((on) => `<i class="${on ? 'on' : ''}"></i>`).join('');
  return `<span class="hand-glyph ${extraClass}" aria-hidden="true">${bars}</span>`;
}

function initTutorial() {
  const leftList = $('tut-left-list');
  const rightChords = $('tut-right-chords');
  const rightControls = $('tut-right-controls');
  if (!leftList || !rightChords || !rightControls) return;

  let selLeft = TUT_LEFT[0];
  let selRight = TUT_RIGHT_CHORDS[0];
  let simOctave = 3;

  function updateFormula() {
    const rootEl = $('tut-sim-root');
    const leftDescEl = $('tut-sim-left-desc');
    const qualEl = $('tut-sim-qual');
    const rightDescEl = $('tut-sim-right-desc');
    const chordEl = $('tut-sim-chord');
    const notesEl = $('tut-sim-notes');
    const resultBox = $('tut-sim-result-box');

    rootEl.textContent = selLeft.root;
    leftDescEl.textContent = selLeft.label;
    qualEl.textContent = selRight.badge;
    rightDescEl.textContent = selRight.label;

    if (selRight.kind === 'mute') {
      resultBox.classList.add('is-muted');
      chordEl.textContent = 'Diam';
      notesEl.textContent = 'Suara berhenti (mute)';
      return;
    }

    resultBox.classList.remove('is-muted');
    if (selRight.kind === 'octUp' || selRight.kind === 'octDown') {
      chordEl.textContent = `Oktaf ${simOctave}`;
      notesEl.textContent = selRight.kind === 'octUp' ? 'Nada bergeser lebih tinggi' : 'Nada bergeser lebih rendah';
      return;
    }

    const info = getChordNotes(selLeft.root, selRight.isSharp, selRight.quality, simOctave);
    chordEl.textContent = info.chordName.replace('#', '♯');
    // Show clean pitch-class notes (skip duplicated bass root)
    const voicing = info.notes.slice(1).map((n) => n.replace(/\d+$/, '').replace('#', '♯'));
    notesEl.textContent = `${voicing.join(' · ')}  (Oct ${simOctave})`;
  }

  function makeItem(item, side, onSelect) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `tut-item${item.kind === 'mute' ? ' is-mute' : ''}`;
    const glyphClass = item.kind === 'mute' ? 'is-fist' : item.kind === 'octDown' ? 'is-down' : '';
    const badge = side === 'left' ? item.root : item.badge;
    btn.innerHTML = `${renderFingerGlyph(item.fingers, glyphClass)}<span class="tut-item-info"><b>${item.label}</b><span>${item.hint}</span></span><span class="tut-badge">${badge}</span>`;
    btn.addEventListener('click', () => onSelect(btn));
    return btn;
  }

  const leftBtns = [];
  TUT_LEFT.forEach((item, idx) => {
    const btn = makeItem(item, 'left', (clicked) => {
      selLeft = item;
      leftBtns.forEach((b) => b.classList.toggle('active', b === clicked));
      updateFormula();
    });
    if (idx === 0) btn.classList.add('active');
    leftBtns.push(btn);
    leftList.appendChild(btn);
  });

  const rightBtns = [];
  const bindRight = (container, list) => {
    list.forEach((item) => {
      const btn = makeItem(item, 'right', (clicked) => {
        selRight = item;
        if (item.kind === 'octUp') simOctave = Math.min(4, simOctave + 1);
        if (item.kind === 'octDown') simOctave = Math.max(2, simOctave - 1);
        rightBtns.forEach((b) => b.classList.toggle('active', b === clicked));
        updateFormula();
      });
      rightBtns.push(btn);
      container.appendChild(btn);
    });
  };

  bindRight(rightChords, TUT_RIGHT_CHORDS);
  bindRight(rightControls, TUT_RIGHT_CONTROLS);
  if (rightBtns[0]) rightBtns[0].classList.add('active');
  updateFormula();
}

initTutorial();

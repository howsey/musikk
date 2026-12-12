import { initAccessibility } from './accessibility.js';
import { initVoiceLab } from './voiceLab.js';
import { isUserLeft, getSwap, setSwap } from './handedness.js';
import { apiFetch, getCurrentUser } from './api.js';
import './style.css';
import {
  getFingerStates,
  classifyLeftHand,
  classifyRightHand,
  RIGHT_CLASS_INFO,
  GestureStabilizer,
  HandSideTracker
} from './gestureDetector.js';
import { HandLandmarkSmoother, OneEuroFilter } from './oneEuroFilter.js';
import { getChordNotes } from './musicTheory.js';
import { AudioEngine } from './audioEngine.js';
import { Visualizer } from './visualizer.js';

// DOM Elements
const videoElement = document.getElementById('webcam-video');
const canvasElement = document.getElementById('vision-canvas');
const btnToggleEngine = document.getElementById('btn-toggle-engine');
const cameraStatusBadge = document.getElementById('camera-status');
const audioStatusBadge = document.getElementById('audio-status');

// HUD Elements
const leftHandCard = document.getElementById('card-left-hand');
const leftHandStatus = document.getElementById('left-hand-status');
const leftNoteDisplay = document.getElementById('left-note-display');
const leftGestureName = document.getElementById('left-gesture-name');
const leftFingersDetail = document.getElementById('left-fingers-detail');
const leftFingersBar = document.getElementById('left-fingers-bar');

const rightHandCard = document.getElementById('card-right-hand');
const rightHandStatus = document.getElementById('right-hand-status');
const rightTypeDisplay = document.getElementById('right-type-display');
const rightGestureName = document.getElementById('right-gesture-name');
const rightFingersDetail = document.getElementById('right-fingers-detail');
const rightFingersBar = document.getElementById('right-fingers-bar');

const currentChordNameElem = document.getElementById('current-chord-name');
const currentChordNotesElem = document.getElementById('current-chord-notes');
const soundIndicator = document.getElementById('sound-indicator');
const pianoStrip = document.getElementById('piano-strip');
const stageMsg = document.getElementById('stage-msg');

// Theme (follows the selected sound preset) and light/dark mode
const root = document.documentElement;
const btnMode = document.getElementById('btn-mode');
const btnLandingMode = document.getElementById('btn-landing-mode');
const metaColorScheme = document.querySelector('meta[name="color-scheme"]');
function applyTheme(key) {
  root.dataset.theme = key;
  window.dispatchEvent(new Event('themechange'));
}
function applyMode(mode, persist = true) {
  const next = mode === 'light' ? 'light' : 'dark';
  root.dataset.mode = next;
  if (metaColorScheme) metaColorScheme.content = next;
  if (persist) {
    try { localStorage.setItem('aether-mode', next); } catch (e) { /* storage blocked */ }
  }
  const label = next === 'dark' ? 'Ganti ke mode terang' : 'Ganti ke mode gelap';
  if (btnMode) btnMode.textContent = next === 'dark' ? 'Mode terang' : 'Mode gelap';
  if (btnLandingMode) {
    btnLandingMode.setAttribute('aria-label', label);
    const sr = btnLandingMode.querySelector('.sr-only');
    if (sr) sr.textContent = label;
  }
  window.dispatchEvent(new Event('themechange'));
}
const toggleMode = () => applyMode(root.dataset.mode === 'dark' ? 'light' : 'dark');
if (btnMode) btnMode.addEventListener('click', toggleMode);
if (btnLandingMode) btnLandingMode.addEventListener('click', toggleMode);
window.addEventListener('storage', (e) => {
  if (e.key === 'aether-mode' && (e.newValue === 'light' || e.newValue === 'dark')) {
    applyMode(e.newValue, false);
  }
});
applyMode(root.dataset.mode || 'dark', false);

const chkSwap = document.getElementById('chk-swap');
chkSwap.checked = getSwap();
chkSwap.addEventListener('change', () => setSwap(chkSwap.checked));

const handHint = document.getElementById('hand-hint');

// Rotary knobs drawn on top of the (hidden) range inputs
const knobs = [];
document.querySelectorAll('input[type=range]').forEach(input => {
  const knob = document.createElement('div');
  knob.className = 'knob';
  knob.innerHTML = '<svg viewBox="0 0 72 72" width="76" height="76" aria-hidden="true"><circle class="knob-body" cx="36" cy="36" r="24"/><path class="knob-track" fill="none" stroke-width="5" stroke-linecap="round"/><path class="knob-val" fill="none" stroke-width="5" stroke-linecap="round"/><line class="knob-ptr" stroke-width="3" stroke-linecap="round"/></svg>';
  input.after(knob);
  const track = knob.querySelector('.knob-track'), val = knob.querySelector('.knob-val'), ptr = knob.querySelector('.knob-ptr');
  const pt = (a, r) => [36 + r * Math.cos(a * Math.PI / 180), 36 + r * Math.sin(a * Math.PI / 180)];
  const arc = (a0, a1) => { const [x0, y0] = pt(a0, 31), [x1, y1] = pt(a1, 31); return `M${x0} ${y0}A31 31 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`; };
  const frac = () => (input.value - input.min) / (input.max - input.min);
  const fire = () => input.dispatchEvent(new Event('input', { bubbles: true }));
  track.setAttribute('d', arc(135, 404.9));
  let last = null, drag = null;
  knobs.push(() => {
    if (input.value === last) return;
    last = input.value;
    const a = 135 + 270 * frac();
    val.setAttribute('d', frac() > 0.003 ? arc(135, a) : '');
    const [x0, y0] = pt(a, 9), [x1, y1] = pt(a, 21);
    ptr.setAttribute('x1', x0); ptr.setAttribute('y1', y0); ptr.setAttribute('x2', x1); ptr.setAttribute('y2', y1);
  });
  knob.addEventListener('pointerdown', e => { knob.setPointerCapture(e.pointerId); drag = { y: e.clientY, f: frac() }; });
  knob.addEventListener('pointermove', e => {
    if (!drag) return;
    const f = Math.max(0, Math.min(1, drag.f + (drag.y - e.clientY) / 160));
    const step = parseFloat(input.step) || 1;
    input.value = Math.round((+input.min + f * (input.max - input.min)) / step) * step;
    fire();
  });
  knob.addEventListener('pointerup', () => { drag = null; });
  knob.addEventListener('dblclick', () => { input.value = input.defaultValue; fire(); });
});
(function syncKnobs() {
  knobs.forEach(update => update());
  requestAnimationFrame(syncKnobs);
})();

// Settings (gear) panel with 3 clean UCD tabs (Suara · Vokal · Pengaturan)
const btnMenu = document.getElementById('btn-menu');
const menuPanel = document.getElementById('menu-panel');
function setMenu(open) {
  menuPanel.classList.toggle('hidden', !open);
  btnMenu.setAttribute('aria-expanded', String(open));
}
function setMenuTab(tabName) {
  menuPanel.querySelectorAll('[data-menu-tab]').forEach((tab) => {
    const active = tab.dataset.menuTab === tabName;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', String(active));
  });
  menuPanel.querySelectorAll('[data-menu-pane]').forEach((pane) => {
    pane.classList.toggle('hidden', pane.dataset.menuPane !== tabName);
  });
}
menuPanel.querySelectorAll('[data-menu-tab]').forEach((tab) => {
  tab.addEventListener('click', () => setMenuTab(tab.dataset.menuTab));
});
btnMenu.addEventListener('click', () => setMenu(menuPanel.classList.contains('hidden')));
document.addEventListener('click', e => { if (!menuPanel.contains(e.target) && !btnMenu.contains(e.target)) setMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { setMenu(false); btnMenu.focus(); } });
window.addEventListener('vocalsign:open-panel', (e) => {
  setMenu(true);
  setMenuTab(e.detail === 'voice' ? 'voice' : 'presets');
});

// HCI Glanceable Quick Gesture Card (slim right-docked card with Kiri | Kanan tabs)
const btnQuickGuide = document.getElementById('btn-quick-guide');
const quickGuideDrawer = document.getElementById('quick-guide-drawer');
const btnCloseGuide = document.getElementById('btn-close-guide');
if (btnQuickGuide && quickGuideDrawer) {
  const setQuickGuide = (open) => {
    quickGuideDrawer.classList.toggle('hidden', !open);
    btnQuickGuide.setAttribute('aria-expanded', String(open));
  };
  const setQgTab = (side) => {
    quickGuideDrawer.querySelectorAll('[data-qg-tab]').forEach((tab) => {
      const active = tab.dataset.qgTab === side;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    quickGuideDrawer.querySelectorAll('[data-qg-pane]').forEach((pane) => {
      pane.classList.toggle('hidden', pane.dataset.qgPane !== side);
    });
  };
  quickGuideDrawer.querySelectorAll('[data-qg-tab]').forEach((tab) => {
    tab.addEventListener('click', () => setQgTab(tab.dataset.qgTab));
  });
  btnQuickGuide.addEventListener('click', () => setQuickGuide(quickGuideDrawer.classList.contains('hidden')));
  if (btnCloseGuide) btnCloseGuide.addEventListener('click', () => setQuickGuide(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setQuickGuide(false);
  });
}

// Sidebar controls
const presetButtons = document.querySelectorAll('.preset-btn');
const sliderCutoff = document.getElementById('slider-cutoff');
const sliderReverb = document.getElementById('slider-reverb');
const sliderVolume = document.getElementById('slider-volume');
const cutoffValElem = document.getElementById('cutoff-val');
const reverbValElem = document.getElementById('reverb-val');
const volValElem = document.getElementById('vol-val');

const btnOctDown = document.getElementById('btn-oct-down');
const btnOctUp = document.getElementById('btn-oct-up');
const octDisplay = document.getElementById('oct-display');


// Instances
const audioEngine = new AudioEngine();
initVoiceLab(audioEngine);
const visualizer = new Visualizer(canvasElement);

const leftStabilizer = new GestureStabilizer(4);   // 4 stable frames to switch
const rightStabilizer = new GestureStabilizer(4);
const handSideTracker = new HandSideTracker();
const leftSmoother = new HandLandmarkSmoother(21);
const rightSmoother = new HandLandmarkSmoother(21);
const leftWorldSmoother = new HandLandmarkSmoother(21);
const rightWorldSmoother = new HandLandmarkSmoother(21);
const yCutoffFilter = new OneEuroFilter(60, 1.2, 0.04, 1.0);

let isRunning = false;
let cameraInstance = null;
let handsInstance = null;

// State
let currentRoot = null;
let currentQuality = 'Major';
let currentIsSharp = false;
let isMuted = false;
let currentChordData = null;
let baseOctave = 3;
let prevLeftStates = null;
let prevRightStates = null;
let octaveLatch = null;

// Initialize Virtual Piano Keyboard (3 Octaves: Octave 2, 3, 4)
function buildPianoKeyboard() {
  pianoStrip.innerHTML = '';
  const notesOrder = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const startOctave = 2;
  const numOctaves = 3;

  let whiteKeyIndex = 0;
  const whiteKeyWidthPercent = 100 / (numOctaves * 7);

  for (let oct = startOctave; oct < startOctave + numOctaves; oct++) {
    for (const note of notesOrder) {
      const isBlack = note.includes('#');
      const noteName = `${note}${oct}`;
      const keyElem = document.createElement('div');
      keyElem.classList.add('piano-key');
      keyElem.dataset.note = noteName;

      if (isBlack) {
        keyElem.classList.add('black');
        // Position black key between corresponding white keys
        const leftPos = (whiteKeyIndex - 0.35) * whiteKeyWidthPercent;
        keyElem.style.left = `${leftPos}%`;
        keyElem.style.width = `${whiteKeyWidthPercent * 0.7}%`;
      } else {
        keyElem.classList.add('white');
        whiteKeyIndex++;
      }

      pianoStrip.appendChild(keyElem);
    }
  }
}

// Update illuminated keys on the piano keyboard
function updatePianoKeys(activeNotes = [], bassNote = '') {
  const allKeys = pianoStrip.querySelectorAll('.piano-key');
  allKeys.forEach(k => {
    k.classList.remove('active-note', 'active-root');
  });

  activeNotes.forEach(note => {
    const key = pianoStrip.querySelector(`[data-note="${note}"]`);
    if (key) {
      if (note === bassNote) {
        key.classList.add('active-root');
      } else {
        key.classList.add('active-note');
      }
    }
  });
}

// Setup MediaPipe Hands
async function setupMediaPipe() {
  let HandsClass = window.Hands;
  if (!HandsClass) {
    const mp = await import('@mediapipe/hands');
    HandsClass = mp.Hands || mp.default?.Hands || mp.default;
  }

  if (!HandsClass) {
    throw new Error('Pustaka MediaPipe Hands tidak ditemukan. Pastikan file script termuat.');
  }

  handsInstance = new HandsClass({
    locateFile: (file) => `/@mediapipe/hands/${file}`
  });

  handsInstance.setOptions({
    maxNumHands: 2,
    modelComplexity: 1,
    minDetectionConfidence: 0.65,
    minTrackingConfidence: 0.6
  });

  handsInstance.onResults(onHandResults);

  // Setup camera stream via native getUserMedia
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    throw new Error('Browser tidak mengizinkan akses kamera atau protokol tidak aman (gunakan http://localhost).');
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    video: {
      width: { ideal: 1280 },
      height: { ideal: 720 },
      facingMode: 'user'
    },
    audio: false
  });

  videoElement.srcObject = stream;
  
  // Safe video play without promise hanging
  try {
    await videoElement.play();
  } catch (err) {
    console.warn('Video play warning:', err);
  }

  // Size canvas to video dimensions
  canvasElement.width = videoElement.videoWidth || 1280;
  canvasElement.height = videoElement.videoHeight || 720;

  // Process frames loop with concurrency lock
  let isProcessingFrame = false;
  async function processVideoFrame() {
    if (!isRunning) return;
    if (!isProcessingFrame && videoElement.readyState >= 2 && handsInstance) {
      isProcessingFrame = true;
      try {
        await handsInstance.send({ image: videoElement });
      } catch (err) {
        console.warn('Tracking frame warning:', err);
      } finally {
        isProcessingFrame = false;
      }
    }
    if (isRunning) {
      requestAnimationFrame(processVideoFrame);
    }
  }
  requestAnimationFrame(processVideoFrame);
}


// Update finger status pills in HUD
function updateFingerPills(container, fingerStates) {
  const pills = container.querySelectorAll('.f-pill');
  pills.forEach(pill => {
    const fingerName = pill.dataset.finger;
    if (fingerStates && fingerStates[fingerName]) {
      pill.classList.add('active');
    } else {
      pill.classList.remove('active');
    }
  });
}

// Highlight active item in Cheat Sheet
function updateCheatSheetHighlight(root, quality, isSharp) {
  document.querySelectorAll('#tab-left-content .gesture-item').forEach(item => {
    if (root && item.dataset.gesture === root) {
      item.classList.add('highlighted');
    } else if (!root && item.dataset.gesture === 'REST') {
      item.classList.add('highlighted');
    } else {
      item.classList.remove('highlighted');
    }
  });

  const qualityKey = isSharp ? 'Sharp' : quality;
  document.querySelectorAll('#tab-right-content .gesture-item').forEach(item => {
    if (item.dataset.gesture === qualityKey) {
      item.classList.add('highlighted');
    } else {
      item.classList.remove('highlighted');
    }
  });
}

// Main Hand Tracking Callback (Model v3: 3D World + Strict OOD + HandSideTracker + 👍/👎 Octave)
function onHandResults(results) {
  const nowMs = performance.now();
  {
    const n = (results.multiHandLandmarks || []).length;
    handHint.classList.toggle('hidden', n > 0 || !isRunning);
  }
  visualizer.render(videoElement, results, currentChordData, audioEngine);

  let rawLeft = null;
  let rawRight = null;
  let rawLeftWorld = null;
  let rawRightWorld = null;

  if (results.multiHandLandmarks && results.multiHandedness) {
    const candidates = [];
    for (let i = 0; i < results.multiHandLandmarks.length; i++) {
      const lm = results.multiHandLandmarks[i];
      const worldLm = results.multiHandWorldLandmarks?.[i] || null;
      const handedness = results.multiHandedness[i];
      const score = typeof handedness.score === 'number' ? handedness.score : 0.9;
      // Convert raw camera X to mirrored screen X (Left hand < 0.5, Right hand > 0.5)
      const centerX = 1.0 - (lm[0].x + lm[9].x) * 0.5;
      const centerY = (lm[0].y + lm[9].y) * 0.5;
      const label = isUserLeft(handedness.label) ? 'Left' : 'Right';
      candidates.push({ lm, worldLm, label, score, centerX, centerY });
    }
    const assigned = handSideTracker.assign(candidates, nowMs);
    if (assigned.left) {
      rawLeft = assigned.left.lm;
      rawLeftWorld = assigned.left.worldLm;
    }
    if (assigned.right) {
      rawRight = assigned.right.lm;
      rawRightWorld = assigned.right.worldLm;
    }
  } else {
    handSideTracker.assign([], nowMs);
  }

  const aspect =
    videoElement && videoElement.videoHeight
      ? (videoElement.videoWidth || 1280) / videoElement.videoHeight
      : 1.7778;

  // --- 1. PROCESS LEFT HAND (7 Root Notes C-B; Fist & OOD Ignored) ---
  if (rawLeft) {
    leftHandCard.classList.add('detected');
    leftHandStatus.textContent = 'Terdeteksi';

    const smoothLeft = leftSmoother.smooth(rawLeft, nowMs);
    const smoothLeftWorld = rawLeftWorld ? leftWorldSmoother.smooth(rawLeftWorld, nowMs) : null;
    const fingerStates = getFingerStates(smoothLeft, smoothLeftWorld, prevLeftStates, aspect);
    prevLeftStates = fingerStates;
    updateFingerPills(leftFingersBar, fingerStates);

    const classification = classifyLeftHand(fingerStates);
    if (classification.root) {
      const stableRoot = leftStabilizer.update(classification.root);
      if (stableRoot) {
        currentRoot = stableRoot;
        if (!rawRight) isMuted = false;
      }
      leftNoteDisplay.textContent = classification.root;
    } else {
      leftStabilizer.reset();
      leftNoteDisplay.textContent = currentRoot || '-';
    }
    leftGestureName.textContent = classification.gestureName;
    leftFingersDetail.textContent = classification.fingersDesc;
  } else {
    leftHandCard.classList.remove('detected');
    leftHandStatus.textContent = 'Mencari tangan...';
    updateFingerPills(leftFingersBar, null);
    leftSmoother.reset();
    leftWorldSmoother.reset();
    prevLeftStates = null;
    leftStabilizer.reset();
  }

  // --- 2. PROCESS RIGHT HAND (11 Static 1-Frame Classes: 9 Chord/Mute + 👍/👎 Octave) ---
  if (rawRight) {
    rightHandCard.classList.add('detected');
    rightHandStatus.textContent = 'Terdeteksi';

    const smoothRight = rightSmoother.smooth(rawRight, nowMs);
    const smoothRightWorld = rawRightWorld ? rightWorldSmoother.smooth(rawRightWorld, nowMs) : null;
    const fingerStates = getFingerStates(smoothRight, smoothRightWorld, prevRightStates, aspect);
    prevRightStates = fingerStates;
    updateFingerPills(rightFingersBar, fingerStates);

    const classification = classifyRightHand(fingerStates);
    const isOctPose = Boolean(classification && classification.octaveDelta !== 0);

    if (classification) {
      if (!isOctPose) octaveLatch = null;
      rightStabilizer.thresholdFrames = classification.isRest ? 3 : 4;
      const stableId = rightStabilizer.update(classification.key);
      const info = stableId ? RIGHT_CLASS_INFO[stableId] : null;
      if (info) {
        if (info.octaveDelta) {
          if (octaveLatch !== stableId) {
            octaveLatch = stableId;
            const nextOct = Math.max(2, Math.min(4, baseOctave + info.octaveDelta));
            if (nextOct !== baseOctave) {
              baseOctave = nextOct;
              showOct();
              audioEngine.setOctave(baseOctave);
            }
          }
          rightTypeDisplay.textContent = info.octaveDelta > 0 ? `👍 Oct ${baseOctave}` : `👎 Oct ${baseOctave}`;
        } else if (info.isRest) {
          isMuted = true;
          rightTypeDisplay.textContent = 'DIAM';
        } else {
          isMuted = false;
          currentQuality = info.quality;
          currentIsSharp = info.isSharp;
          rightTypeDisplay.textContent = currentIsSharp ? `# ${currentQuality}` : currentQuality;
        }
      }
      rightGestureName.textContent = classification.gestureName;
      rightFingersDetail.textContent = classification.fingersDesc;
    } else {
      rightStabilizer.reset();
      octaveLatch = null;
      rightGestureName.textContent = 'Gestur Tidak Dikenal (Ditahan)';
      rightFingersDetail.textContent = `${fingerStates.count} Jari`;
    }

    // Hand Y position continuous modulation for filter cutoff (frozen during DIAM, 👍/👎, or OOD)
    if (classification && !classification.isRest && !isOctPose) {
      const rawNormY = Math.max(0, Math.min(1, 1.0 - smoothRight[0].y));
      const normalizedMod = Math.max(0, Math.min(1, yCutoffFilter.filter(rawNormY, nowMs)));
      audioEngine.setFilterModulation(normalizedMod);
      sliderCutoff.value = normalizedMod.toFixed(2);
      cutoffValElem.textContent = `${Math.round(400 + normalizedMod * 8000)} Hz`;
    }
  } else {
    rightHandCard.classList.remove('detected');
    rightHandStatus.textContent = 'Tidak terlihat';
    updateFingerPills(rightFingersBar, null);
    rightSmoother.reset();
    rightWorldSmoother.reset();
    prevRightStates = null;
    rightStabilizer.reset();
    octaveLatch = null;
  }

  if (audioEngine.keyboardMode) return; // keys drive the sound while keyboard mode is on

  // --- 3. TRIGGER MUSIC ENGINE SEAMLESSLY ---
  if (currentRoot && !isMuted) {
    const chordInfo = getChordNotes(currentRoot, currentIsSharp, currentQuality, baseOctave);
    currentChordData = chordInfo;

    const qualitySuffix = {
      Major: '',
      Minor: 'm',
      Dom7: '<sup>7</sup>',
      Maj7: 'maj<sup>7</sup>',
      Min7: 'm<sup>7</sup>',
      Sus4: 'sus<sup>4</sup>'
    }[chordInfo.quality] ?? '';
    currentChordNameElem.innerHTML = chordInfo.actualRoot.replace('#', '♯') + qualitySuffix;

    // Render note chips
    currentChordNotesElem.innerHTML = chordInfo.notes.map((note, idx) => {
      const isBass = idx === 0;
      return `<span class="note-chip ${isBass ? 'bass' : ''}">${note}</span>`;
    }).join('');

    soundIndicator.classList.add('playing');
    updatePianoKeys(chordInfo.notes, chordInfo.notes[0]);
    updateCheatSheetHighlight(currentRoot, currentQuality, currentIsSharp);

    // Play chord with smooth crossfade
    audioEngine.playChord(chordInfo);
  } else {
    currentChordData = null;
    currentChordNameElem.textContent = 'Diam';
    currentChordNotesElem.innerHTML = `<span class="note-chip empty">Kepalkan tangan kanan untuk berhenti</span>`;
    soundIndicator.classList.remove('playing');
    updatePianoKeys([], '');
    updateCheatSheetHighlight(null, null, false);
    audioEngine.stopChord();
  }
}

// Toggle Engine Button
btnToggleEngine.addEventListener('click', async () => {
  if (!isRunning) {
    btnToggleEngine.innerHTML = `<span class="btn-icon"><svg class="ic"><use href="#i-wave"/></svg></span><span class="btn-text">Mengaktifkan...</span>`;
    try {
      await audioEngine.init();
      audioStatusBadge.innerHTML = `<svg class="ic st green"><use href="#i-audio"/></svg><span>Audio</span>`;

      await setupMediaPipe();
      cameraStatusBadge.innerHTML = `<svg class="ic st green"><use href="#i-cam"/></svg><span>Kamera</span>`;

      isRunning = true;
      stageMsg.classList.add('hidden');
      btnToggleEngine.classList.add('active');
      btnToggleEngine.innerHTML = `<span class="btn-icon"><svg class="ic"><use href="#i-stop"/></svg></span><span class="btn-text">Hentikan</span>`;
    } catch (err) {
      console.error('Failed to start synth:', err);
      stageMsg.textContent = 'Kamera atau audio gagal menyala: ' + err.message + '. Periksa izin kamera di browser, lalu tekan Mulai lagi.';
      stageMsg.classList.remove('hidden');
      btnToggleEngine.innerHTML = `<span class="btn-icon"><svg class="ic"><use href="#i-play"/></svg></span><span class="btn-text">Mulai</span>`;
    }
  } else {
    isRunning = false;
    stageMsg.textContent = 'Synth dihentikan. Tekan Mulai untuk lanjut.';
    stageMsg.classList.remove('hidden');
    audioEngine.stopChord();
    btnToggleEngine.classList.remove('active');
    btnToggleEngine.innerHTML = `<span class="btn-icon"><svg class="ic"><use href="#i-play"/></svg></span><span class="btn-text">Mulai</span>`;
    cameraStatusBadge.innerHTML = `<svg class="ic st yellow"><use href="#i-cam"/></svg><span>Kamera</span>`;
    audioStatusBadge.innerHTML = `<svg class="ic st red"><use href="#i-mute"/></svg><span>Audio</span>`;
  }
});

// Preset switcher
presetButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    presetButtons.forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.cloud-pick.active').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const preset = btn.dataset.preset;
    audioEngine.setPreset(preset);
    applyTheme(preset);
  });
});

// Cloud Presets (/api/presets)
const presetSaveName = document.getElementById('preset-save-name');
const btnSavePreset = document.getElementById('btn-save-preset');
const presetCloudStatus = document.getElementById('preset-cloud-status');
const cloudPresetsList = document.getElementById('cloud-presets-list');

function escapeHtmlText(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function refreshCloudPresets() {
  if (!cloudPresetsList) return;
  try {
    const data = await apiFetch('/api/presets');
    const presets = Array.isArray(data?.presets) ? data.presets : [];
    const currentUser = getCurrentUser();
    cloudPresetsList.innerHTML = '';

    presets.slice(0, 15).forEach((preset) => {
      const row = document.createElement('div');
      row.className = 'cloud-item';

      const pick = document.createElement('button');
      pick.type = 'button';
      pick.className = 'cloud-pick';
      const oscType = preset.oscillator?.type || 'synth';
      pick.innerHTML = `<b>${escapeHtmlText(preset.name)}</b><span>${escapeHtmlText(oscType)}</span>`;
      pick.addEventListener('click', () => {
        presetButtons.forEach(b => b.classList.remove('active'));
        document.querySelectorAll('#cloud-presets-list .cloud-pick.active').forEach(b => b.classList.remove('active'));
        pick.classList.add('active');
        audioEngine.applyCustomPreset(preset);
        if (preset.filter_cutoff) cutoffValElem.textContent = `${Math.round(preset.filter_cutoff)} Hz`;
        if (preset.reverb_wet !== undefined) {
          reverbValElem.textContent = `${Math.round(Number(preset.reverb_wet) * 100)}%`;
        }
        if (presetCloudStatus) presetCloudStatus.textContent = `Aktif: "${preset.name}"`;
      });
      row.appendChild(pick);

      if (currentUser && preset.user_id === currentUser.id && !preset.is_default) {
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'cloud-del';
        del.textContent = 'Hapus';
        del.addEventListener('click', async () => {
          del.disabled = true;
          try {
            await apiFetch(`/api/presets/${preset.id}`, { method: 'DELETE' });
            if (presetCloudStatus) presetCloudStatus.textContent = `"${preset.name}" dihapus.`;
            refreshCloudPresets();
          } catch (err) {
            if (presetCloudStatus) presetCloudStatus.textContent = err.message || 'Gagal menghapus preset.';
            del.disabled = false;
          }
        });
        row.appendChild(del);
      }

      cloudPresetsList.appendChild(row);
    });
  } catch {
    // Non-blocking saat backend offline
  }
}

if (btnSavePreset && presetSaveName) {
  btnSavePreset.addEventListener('click', async () => {
    if (!getCurrentUser()) {
      if (presetCloudStatus) presetCloudStatus.textContent = 'Masuk terlebih dahulu untuk menyimpan preset ke cloud.';
      return;
    }
    const name = presetSaveName.value.trim();
    if (!name || name.length > 80) {
      if (presetCloudStatus) presetCloudStatus.textContent = 'Nama preset wajib diisi (1–80 karakter).';
      presetSaveName.focus();
      return;
    }

    const cutoffHz = Math.round(400 + parseFloat(sliderCutoff.value) * 8000);
    const reverbWet = parseFloat(sliderReverb.value);
    const snapshot = audioEngine.getSynthSnapshot(cutoffHz, reverbWet);

    btnSavePreset.disabled = true;
    if (presetCloudStatus) presetCloudStatus.textContent = 'Menyimpan preset…';
    try {
      await apiFetch('/api/presets', {
        method: 'POST',
        body: JSON.stringify({
          name,
          is_public: true,
          ...snapshot
        })
      });
      presetSaveName.value = '';
      if (presetCloudStatus) presetCloudStatus.textContent = `Preset "${name}" berhasil disimpan!`;
      refreshCloudPresets();
    } catch (err) {
      if (presetCloudStatus) presetCloudStatus.textContent = err.message || 'Gagal menyimpan preset.';
    } finally {
      btnSavePreset.disabled = false;
    }
  });
}

window.addEventListener('vocalsign:auth-changed', refreshCloudPresets);
refreshCloudPresets();

// Slider events
sliderCutoff.addEventListener('input', (e) => {
  const val = parseFloat(e.target.value);
  audioEngine.setFilterModulation(val);
  cutoffValElem.textContent = `${Math.round(400 + val * 8000)} Hz`;
});

sliderReverb.addEventListener('input', (e) => {
  const val = parseFloat(e.target.value);
  if (audioEngine.reverb) audioEngine.reverb.wet.rampTo(val, 0.1);
  reverbValElem.textContent = `${Math.round(val * 100)}%`;
});

sliderVolume.addEventListener('input', (e) => {
  const val = parseFloat(e.target.value);
  audioEngine.setVolume(val);
  volValElem.textContent = `${val} dB`;
});

// Octave controls (buttons and slider stay in sync)
const sliderOct = document.getElementById('slider-octave');
const octVal = document.getElementById('octave-val');
function showOct() {
  octDisplay.textContent = `Octave: ${baseOctave}`;
  octVal.textContent = baseOctave;
  sliderOct.value = baseOctave;
}
sliderOct.addEventListener('input', () => {
  baseOctave = +sliderOct.value;
  showOct();
  audioEngine.setOctave(baseOctave);
});
btnOctDown.addEventListener('click', () => {
  if (baseOctave > 2) {
    baseOctave--;
    showOct();
    audioEngine.setOctave(baseOctave);
    if (currentRoot) onHandResults({ multiHandLandmarks: [], multiHandedness: [] });
  }
});

btnOctUp.addEventListener('click', () => {
  if (baseOctave < 4) {
    baseOctave++;
    showOct();
    audioEngine.setOctave(baseOctave);
    if (currentRoot) onHandResults({ multiHandLandmarks: [], multiHandedness: [] });
  }
});

// Cheat sheet tab switcher


// Build initial keyboard
buildPianoKeyboard();

initAccessibility(audioEngine, updatePianoKeys);

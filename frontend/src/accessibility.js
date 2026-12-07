// Input and accessibility options: keyboard mode, reduced motion, developer telemetry.
import { getChordNotes } from './musicTheory.js';

const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const SUF = { Major: '', Minor: 'm', Maj7: 'maj<sup>7</sup>', Min7: 'm<sup>7</sup>' };
const ROOTS = { Digit1: 'C', Digit2: 'D', Digit3: 'E', Digit4: 'F', Digit5: 'G', Digit6: 'A', Digit7: 'B' };
const QUAL = { KeyQ: 'Major', KeyW: 'Minor', KeyE: 'Maj7', KeyR: 'Min7' };
const save = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } };
const typing = (el) => el && (/^(TEXTAREA|SELECT)$/.test(el.tagName) || (el.tagName === 'INPUT' && el.type !== 'checkbox') || el.isContentEditable);

export function initAccessibility(engine, updatePianoKeys) {
  // reduced motion
  const motion = $('chk-motion');
  motion.checked = !!root.dataset.reduced;
  motion.addEventListener('change', () => {
    if (motion.checked) root.dataset.reduced = '1'; else delete root.dataset.reduced;
    save('aether-reduced', motion.checked ? '1' : '0');
  });

  // developer telemetry (Shift+D)
  const tele = $('telemetry'), teleChk = $('chk-telemetry');
  const setTele = (on) => { tele.hidden = !on; teleChk.checked = on; };
  teleChk.addEventListener('change', () => setTele(teleChk.checked));

  // keyboard mode
  const kbd = $('chk-kbd'), strip = $('piano-strip');
  const nameEl = $('current-chord-name'), notesEl = $('current-chord-notes');
  let rootNote = null, quality = 'Major', held = false;

  function show(html, notes) {
    nameEl.innerHTML = html;
    notesEl.innerHTML = notes.map((n, i) => `<span class="note-chip ${i === 0 ? 'bass' : ''}">${n}</span>`).join('');
    updatePianoKeys(notes, notes[0]);
  }
  function rest() {
    nameEl.textContent = 'Diam';
    notesEl.innerHTML = `<span class="note-chip empty">${kbd.checked ? 'Tekan 1–7 untuk memainkan chord' : 'Kepalkan tangan kiri untuk berhenti'}</span>`;
    updatePianoKeys([], '');
  }
  function play(sharp) {
    if (!rootNote) return;
    const info = getChordNotes(rootNote, sharp, quality, engine.octave);
    if (!info.notes) return;
    engine.playChord(info, true);
    show(info.actualRoot.replace('#', '♯') + (SUF[info.quality] ?? ''), info.notes);
  }

  kbd.addEventListener('change', async () => {
    engine.keyboardMode = kbd.checked;
    strip.classList.toggle('playable', kbd.checked);
    if (kbd.checked) {
      try { await engine.init(); } catch (e) { kbd.checked = false; engine.keyboardMode = false; strip.classList.remove('playable'); return; }
      $('audio-status').innerHTML = '<svg class="ic st green"><use href="#i-audio"/></svg><span>Audio: Aktif</span>';
    }
    rootNote = null;
    engine.stopChord(true);
    rest();
  });

  document.addEventListener('keydown', (e) => {
    if (typing(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.shiftKey && e.code === 'KeyD' && !e.repeat) { setTele(tele.hidden); return; }
    if (!kbd.checked || e.repeat) return;
    if (ROOTS[e.code]) { rootNote = ROOTS[e.code]; play(e.shiftKey); }
    else if (QUAL[e.code]) { quality = QUAL[e.code]; play(e.shiftKey); }
    else if (e.code === 'Digit0' || (e.code === 'Space' && e.target === document.body)) { e.preventDefault(); rootNote = null; engine.stopChord(true); rest(); }
  });

  // on-screen piano keys can be pressed while keyboard mode is on
  strip.addEventListener('pointerdown', (e) => {
    const key = e.target.closest('.piano-key');
    if (!kbd.checked || !key) return;
    e.preventDefault();
    held = true;
    const note = key.dataset.note;
    engine.playChord({ chordName: note, notes: [note] }, true);
    show(note.replace('#', '♯'), [note]);
  });
  window.addEventListener('pointerup', () => { if (held) { held = false; engine.stopChord(true); rest(); } });
  window.addEventListener('pointercancel', () => { if (held) { held = false; engine.stopChord(true); rest(); } });
}

// Record your own voice, snap it to the nearest note (C-B), and use it as an instrument.
import * as Tone from 'tone';
import { trim, detectPitch, fade } from './pitch.js';

const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const $ = (id) => document.getElementById(id);

export function initVoiceLab(engine) {
  const btn = $('btn-record'), status = $('voice-status');
  const preview = $('btn-preview');
  let rec = null, chunks = [], timer = null, last = null, playing = null;
  preview.addEventListener('click', async () => {
    if (!last) return;
    const ctx = Tone.getContext().rawContext;
    await ctx.resume();
    if (playing) { try { playing.stop(); } catch (e) { /* already stopped */ } }
    playing = ctx.createBufferSource();
    playing.buffer = last;
    playing.connect(ctx.destination);
    playing.start();
  });
  const say = (t) => { status.textContent = t; };

  async function start() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) { say('Browser ini tidak mendukung perekaman suara.'); return; }
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); }
    catch (e) { say('Izin mikrofon ditolak. Izinkan mikrofon di pengaturan browser, lalu coba lagi.'); return; }
    chunks = [];
    rec = new MediaRecorder(stream);
    rec.ondataavailable = (e) => chunks.push(e.data);
    rec.onstop = async () => { stream.getTracks().forEach(t => t.stop()); await process(new Blob(chunks)); };
    rec.start();
    btn.innerHTML = '<svg class="ic"><use href="#i-stop"/></svg> Berhenti';
    btn.classList.add('recording');
    say('Merekam… nyanyikan satu nada yang stabil (maks. 5 detik).');
    timer = setTimeout(stop, 5000);
  }
  function stop() {
    clearTimeout(timer);
    if (rec && rec.state === 'recording') rec.stop();
    btn.innerHTML = '<svg class="ic"><use href="#i-rec"/></svg> Rekam suara';
    btn.classList.remove('recording');
  }
  btn.addEventListener('click', () => (rec && rec.state === 'recording' ? stop() : start()));

  async function process(blob) {
    say('Memproses…');
    try {
      const ctx = Tone.getContext().rawContext;
      const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
      const data = trim(buf.getChannelData(0), buf.sampleRate * 3);
      if (data.length < buf.sampleRate * 0.15) { say('Rekaman terlalu pendek atau terlalu pelan. Coba lagi.'); return; }
      const f = detectPitch(data, buf.sampleRate);
      const midi = f ? Math.round(12 * Math.log2(f / 440) + 69) : 60;
      const ratio = f ? 440 * Math.pow(2, (midi - 69) / 12) / f : 1; // resample so it lands exactly on the note
      const outLen = Math.floor(data.length / ratio);
      const out = ctx.createBuffer(1, outLen, buf.sampleRate);
      const o = out.getChannelData(0);
      for (let i = 0; i < outLen; i++) { const p = i * ratio, j = Math.floor(p), fr = p - j; o[i] = (data[j] || 0) * (1 - fr) + (data[j + 1] || 0) * fr; }
      fade(o, buf.sampleRate);
      const note = NOTES[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1);
      engine.setVoiceSample(out, note);
      last = out;
      preview.disabled = false;
      document.querySelector('[data-preset=my_voice]').disabled = false;
      say(f ? `Siap. Nada terdeteksi ${note} dan dipasangkan ke C–B. Tekan Putar untuk mendengarkan, lalu pilih "Suara Saya" di daftar.`
            : 'Siap, tetapi nada tidak terdeteksi jelas, jadi dianggap C4. Coba nyanyikan satu nada yang stabil.');
    } catch (e) { say('Rekaman gagal diproses. Coba lagi.'); }
  }
}

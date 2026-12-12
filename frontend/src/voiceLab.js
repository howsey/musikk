// Record your own voice, snap it to the nearest note (C1–B6), play locally, and sync with /api/samples.
import * as Tone from 'tone';
import { trim, detectPitch, fade } from './pitch.js';
import { apiFetch, getCurrentUser } from './api.js';

const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const MAX_SAMPLE_BYTES = 5 * 1024 * 1024; // Matches backend 5 MB limit
const $ = (id) => document.getElementById(id);

/**
 * Encode mono AudioBuffer into a valid 16-bit PCM RIFF/WAVE Blob (.wav)
 * Matches backend magic-byte validation (RIFF + WAVE) and audio/wav MIME type.
 */
function encodeWavBlob(audioBuffer) {
  const samples = audioBuffer.getChannelData(0);
  const sampleRate = audioBuffer.sampleRate;
  const numChannels = 1;
  const bitsPerSample = 16;
  const dataLength = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataLength);
  const view = new DataView(buffer);

  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataLength, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * (bitsPerSample / 8), true);
  view.setUint16(32, numChannels * (bitsPerSample / 8), true);
  view.setUint16(34, bitsPerSample, true);
  writeStr(36, 'data');
  view.setUint32(40, dataLength, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

export function initVoiceLab(engine) {
  const btn = $('btn-record');
  const status = $('voice-status');
  const preview = $('btn-preview');
  const nameInput = $('sample-save-name');
  const uploadBtn = $('btn-upload-sample');
  const cloudStatus = $('sample-cloud-status');
  const cloudList = $('cloud-samples-list');

  let rec = null;
  let chunks = [];
  let timer = null;
  let last = null;
  let lastNote = 'C4';
  let playing = null;

  const say = (t) => {
    if (status) status.textContent = t;
  };
  const sayCloud = (t) => {
    if (cloudStatus) cloudStatus.textContent = t;
  };

  preview.addEventListener('click', async () => {
    if (!last) return;
    const ctx = Tone.getContext().rawContext;
    await ctx.resume();
    if (playing) {
      try { playing.stop(); } catch { /* already stopped */ }
    }
    playing = ctx.createBufferSource();
    playing.buffer = last;
    playing.connect(ctx.destination);
    playing.start();
  });

  async function start() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
      say('Browser ini tidak mendukung perekaman suara.');
      return;
    }
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
      });
    } catch {
      say('Izin mikrofon ditolak. Izinkan mikrofon di pengaturan browser, lalu coba lagi.');
      return;
    }
    chunks = [];
    rec = new MediaRecorder(stream);
    rec.ondataavailable = (e) => chunks.push(e.data);
    rec.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      await process(new Blob(chunks));
    };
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

  function activateVoiceBuffer(buffer, note) {
    engine.setVoiceSample(buffer, note);
    last = buffer;
    lastNote = note;
    preview.disabled = false;
    if (uploadBtn) uploadBtn.disabled = false;
    const myVoiceBtn = document.querySelector('[data-preset=my_voice]');
    if (myVoiceBtn) myVoiceBtn.disabled = false;
  }

  async function process(blob) {
    say('Memproses…');
    try {
      const ctx = Tone.getContext().rawContext;
      const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
      const data = trim(buf.getChannelData(0), buf.sampleRate * 3);
      if (data.length < buf.sampleRate * 0.15) {
        say('Rekaman terlalu pendek atau terlalu pelan. Coba lagi.');
        return;
      }
      const f = detectPitch(data, buf.sampleRate);
      // Clamp MIDI to C1 (24) .. B6 (95) to match backend NOTE_REGEX (/^[A-G](#|b)?[1-6]$/)
      const rawMidi = f ? Math.round(12 * Math.log2(f / 440) + 69) : 60;
      const midi = Math.max(24, Math.min(95, rawMidi));
      const ratio = f ? (440 * Math.pow(2, (midi - 69) / 12)) / f : 1;
      const outLen = Math.max(1, Math.floor(data.length / ratio));
      const out = ctx.createBuffer(1, outLen, buf.sampleRate);
      const o = out.getChannelData(0);
      for (let i = 0; i < outLen; i++) {
        const p = i * ratio;
        const j = Math.floor(p);
        const fr = p - j;
        o[i] = (data[j] || 0) * (1 - fr) + (data[j + 1] || 0) * fr;
      }
      fade(o, buf.sampleRate);
      const note = NOTES[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1);
      activateVoiceBuffer(out, note);
      say(
        f
          ? `Siap. Nada terdeteksi ${note} dan dipasangkan ke C–B. Tekan Putar untuk mendengar, atau Upload untuk menyimpan.`
          : 'Siap, nada tidak terdeteksi jelas sehingga dianggap C4. Coba nyanyikan satu nada yang stabil.'
      );
    } catch {
      say('Rekaman gagal diproses. Coba lagi.');
    }
  }

  async function loadCloudSample(sample) {
    sayCloud(`Memuat "${sample.name}"…`);
    try {
      const res = await fetch(sample.file_url);
      if (!res.ok) throw new Error('Gagal mengunduh file audio.');
      const arrayBuf = await res.arrayBuffer();
      const ctx = Tone.getContext().rawContext;
      const decoded = await ctx.decodeAudioData(arrayBuf);
      activateVoiceBuffer(decoded, sample.base_note || 'C4');
      document.querySelectorAll('.preset-btn').forEach((b) => b.classList.remove('active'));
      const myVoiceBtn = document.querySelector('[data-preset=my_voice]');
      if (myVoiceBtn) myVoiceBtn.classList.add('active');
      engine.setPreset('my_voice');
      sayCloud(`Aktif: "${sample.name}" (${sample.base_note || 'C4'}).`);
    } catch {
      sayCloud(`Gagal memuat audio "${sample.name}".`);
    }
  }

  async function refreshCloudSamples() {
    if (!cloudList) return;
    try {
      const data = await apiFetch('/api/samples');
      const samples = Array.isArray(data?.samples) ? data.samples : [];
      const currentUser = getCurrentUser();
      cloudList.innerHTML = '';

      if (samples.length === 0) return;

      samples.slice(0, 12).forEach((sample) => {
        const row = document.createElement('div');
        row.className = 'cloud-item';

        const pick = document.createElement('button');
        pick.type = 'button';
        pick.className = 'cloud-pick';
        pick.innerHTML = `<b>${escapeHtml(sample.name)}</b><span>${escapeHtml(sample.base_note || 'C4')}</span>`;
        pick.addEventListener('click', () => loadCloudSample(sample));
        row.appendChild(pick);

        if (currentUser && sample.user_id === currentUser.id) {
          const del = document.createElement('button');
          del.type = 'button';
          del.className = 'cloud-del';
          del.textContent = 'Hapus';
          del.addEventListener('click', async () => {
            del.disabled = true;
            try {
              await apiFetch(`/api/samples/${sample.id}`, { method: 'DELETE' });
              sayCloud(`"${sample.name}" dihapus.`);
              refreshCloudSamples();
            } catch (err) {
              sayCloud(err.message || 'Gagal menghapus sample.');
              del.disabled = false;
            }
          });
          row.appendChild(del);
        }

        cloudList.appendChild(row);
      });
    } catch {
      // Non-blocking saat backend offline
    }
  }

  if (uploadBtn && nameInput) {
    uploadBtn.addEventListener('click', async () => {
      if (!last) {
        sayCloud('Rekam suara terlebih dahulu sebelum upload.');
        return;
      }
      if (!getCurrentUser()) {
        sayCloud('Masuk terlebih dahulu untuk menyimpan suara ke cloud.');
        return;
      }
      const name = nameInput.value.trim();
      if (!name || name.length > 80) {
        sayCloud('Nama suara wajib diisi (1–80 karakter).');
        nameInput.focus();
        return;
      }

      const wavBlob = encodeWavBlob(last);
      if (wavBlob.size > MAX_SAMPLE_BYTES) {
        sayCloud('Ukuran audio melebihi batas maksimal 5 MB.');
        return;
      }

      uploadBtn.disabled = true;
      sayCloud('Mengupload ke cloud…');
      try {
        const formData = new FormData();
        const safeSlug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'voice-sample';
        formData.append('audio', wavBlob, `${safeSlug}.wav`);
        formData.append('name', name);
        formData.append('base_note', lastNote);
        formData.append('is_public', 'true');

        await apiFetch('/api/samples', { method: 'POST', body: formData });
        nameInput.value = '';
        sayCloud(`"${name}" (${lastNote}) berhasil disimpan ke cloud!`);
        refreshCloudSamples();
      } catch (err) {
        sayCloud(err.message || 'Gagal mengupload suara.');
      } finally {
        uploadBtn.disabled = !last;
      }
    });
  }

  window.addEventListener('vocalsign:auth-changed', refreshCloudSamples);
  refreshCloudSamples();
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

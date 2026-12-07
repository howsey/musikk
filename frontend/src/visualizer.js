// Canvas visualizer: full-screen mirrored camera (cover fit), glowing hand skeletons,
// role badges, chord-change ring, and an oscilloscope line that runs through the knob dock.
import { isUserLeft } from './handedness.js';

export const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17]
];

const token = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

export class Visualizer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dock = document.getElementById('knob-dock');
    this.refreshColors();
    this.mascots = document.querySelectorAll('.mascot[data-live]');
    this.mood = '';
    this.oled = document.getElementById('oled-wave');
    this.oledCtx = this.oled.getContext('2d');
    this.tele = document.getElementById('telemetry');
    this.fps = 60;
    this.last = performance.now();
    this.pulses = [];
    this.lastChord = null;
    this.reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.addEventListener('themechange', () => this.refreshColors());
  }

  refreshColors() {
    this.left = token('--left-hi') || '#8aa4ff';
    this.right = token('--right-hi') || '#ff9d70';
  }

  resize(width, height) {
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
  }

  render(video, handResults, currentChord, audioEngine) {
    const { ctx, canvas } = this;
    const now = performance.now();
    this.fps = this.fps * 0.9 + (1000 / Math.max(1, now - this.last)) * 0.1;
    this.last = now;
    const W = canvas.clientWidth || 640, H = canvas.clientHeight || 480;
    this.resize(W, H);
    ctx.clearRect(0, 0, W, H);

    // cover-fit box: the camera fills the stage, cropping the overflow
    let box = { ox: 0, oy: 0, dw: W, dh: H };
    if (video && video.readyState >= 2 && video.videoWidth) {
      const s = Math.max(W / video.videoWidth, H / video.videoHeight);
      const dw = video.videoWidth * s, dh = video.videoHeight * s;
      box = { ox: (W - dw) / 2, oy: (H - dh) / 2, dw, dh };
      ctx.save();
      ctx.translate(W, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, box.ox, box.oy, dw, dh);
      ctx.restore();
      const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, Math.max(W, H) * 0.7);
      vg.addColorStop(0, 'rgba(9,0,20,0)');
      vg.addColorStop(1, 'rgba(9,0,20,0.55)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);
    }

    if (audioEngine) {
      this.drawWaveform(audioEngine.getWaveformData(), W, H);
      const chord = audioEngine.currentChordName;
      const mood = !audioEngine.isStarted ? 'standby' : (!chord || chord === 'None' || chord === 'Rest') ? 'diam' : 'grooving';
      if (mood !== this.mood) { this.mood = mood; this.mascots.forEach(el => { el.dataset.mood = mood; }); }
      const status = document.getElementById('oled-status');
      const inst = document.querySelector('.preset-btn.active .p-name');
      const label = mood === 'grooving' ? `● PLAYING · ${inst ? inst.textContent : ''}` : mood === 'diam' ? '● MUTE' : '● STANDBY';
      if (status.textContent !== label) status.textContent = label;
      status.dataset.mood = mood;
      if (chord !== this.lastChord) {
        this.lastChord = chord;
        if (!document.documentElement.dataset.reduced && chord && chord !== 'None' && chord !== 'Rest') this.pulses.push(performance.now());
      }
    }
    this.drawPulses(W, H);
    if (!this.tele.hidden) {
      const g = (id) => { const el = document.getElementById(id); return el ? el.textContent : '-'; };
      this.tele.textContent = `L: ${g('left-note-display')} · R: ${g('right-type-display')} · ${g('cutoff-val')} · ${Math.round(this.fps)} FPS`;
    }

    if (handResults && handResults.multiHandLandmarks) {
      handResults.multiHandLandmarks.forEach((raw, i) => {
        const isLeft = isUserLeft(handResults.multiHandedness[i].label);
        const pts = raw.map(p => ({ x: box.ox + (1 - p.x) * box.dw, y: box.oy + p.y * box.dh }));
        this.drawHand(pts, isLeft);
      });
    }
  }

  drawHand(pts, isLeft) {
    const { ctx } = this;
    const color = isLeft ? this.left : this.right;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.shadowBlur = 10;
    ctx.shadowColor = color;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const [a, b] of HAND_CONNECTIONS) {
      ctx.moveTo(pts[a].x, pts[a].y);
      ctx.lineTo(pts[b].x, pts[b].y);
    }
    ctx.stroke();

    ctx.fillStyle = color;
    pts.forEach((p, idx) => {
      const tip = [4, 8, 12, 16, 20].includes(idx);
      ctx.beginPath();
      ctx.arc(p.x, p.y, tip ? 4 : 2.5, 0, Math.PI * 2);
      ctx.fill();
      if (tip) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
        ctx.stroke();
      }
    });

    ctx.shadowBlur = 0;
    ctx.font = '600 11px "Outfit", sans-serif';
    const text = isLeft ? 'TANGAN KIRI · ROOT' : 'TANGAN KANAN · TIPE';
    const bw = ctx.measureText(text).width + 16;
    const bx = pts[0].x - bw / 2, by = Math.min(this.canvas.height - 30, pts[0].y + 22);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, 20, 10);
    ctx.fill();
    ctx.fillStyle = '#0b0614';
    ctx.fillText(text, bx + 8, by + 14);
    ctx.restore();
  }

  drawOled(data) {
    const c = this.oledCtx, w = this.oled.width, h = this.oled.height;
    c.clearRect(0, 0, w, h);
    c.strokeStyle = this.left;
    c.lineWidth = 1.5;
    c.beginPath();
    const step = w / data.length;
    for (let i = 0; i < data.length; i++) {
      const y = h / 2 + data[i] * h * 0.45;
      i ? c.lineTo(i * step, y) : c.moveTo(0, y);
    }
    c.stroke();
  }

  drawPulses(w, h) {
    const now = performance.now();
    this.pulses = this.pulses.filter(t => now - t < 900);
    for (const t of this.pulses) {
      const age = (now - t) / 900;
      this.ctx.save();
      this.ctx.globalAlpha = (1 - age) * 0.7;
      this.ctx.strokeStyle = this.left;
      this.ctx.lineWidth = 1 + 4 * (1 - age);
      this.ctx.beginPath();
      this.ctx.arc(w / 2, h / 2, 40 + age * Math.min(w, h) * 0.55, 0, Math.PI * 2);
      this.ctx.stroke();
      this.ctx.restore();
    }
  }

  drawWaveform(data, w, h) {
    if (!data) return;
    this.drawOled(data);
    const { ctx, canvas } = this;
    // vertical centre of the knob dock, so the line runs straight through the knobs
    let cy = h * 0.8;
    if (this.dock) {
      const r = this.dock.getBoundingClientRect(), c = canvas.getBoundingClientRect();
      if (c.height) cy = (r.top + r.height / 2 - c.top) * (h / c.height);
    }
    ctx.save();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = this.left;
    ctx.shadowBlur = 12;
    ctx.shadowColor = this.left;
    ctx.beginPath();
    const step = w / data.length;
    for (let i = 0; i < data.length; i++) {
      const y = cy + data[i] * h * 0.07;
      i === 0 ? ctx.moveTo(0, y) : ctx.lineTo(i * step, y);
    }
    ctx.stroke();
    ctx.restore();
  }
}

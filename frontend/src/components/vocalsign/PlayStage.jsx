import React from 'react';

const LEFT_ROWS = [
  { gesture: 'C', key: 'C', bars: [0, 1, 0, 0, 0], cue: 'Telunjuk' },
  { gesture: 'D', key: 'D', bars: [0, 1, 1, 0, 0], cue: '2 jari' },
  { gesture: 'E', key: 'E', bars: [0, 1, 1, 1, 0], cue: '3 jari' },
  { gesture: 'F', key: 'F', bars: [0, 1, 1, 1, 1], cue: '4 jari' },
  { gesture: 'G', key: 'G', bars: [1, 1, 1, 1, 1], cue: '5 jari' },
  { gesture: 'A', key: 'A', bars: [1, 0, 0, 0, 0], cue: 'Jempol' },
  { gesture: 'B', key: 'B', bars: [1, 1, 0, 0, 0], cue: 'J + T' }
];

const RIGHT_ROWS = [
  { gesture: 'Major', key: 'Major', bars: [0, 1, 0, 0, 0], cue: '1 jari', cls: 'is-right', keyCls: 'c-right', barCls: 'r' },
  { gesture: 'Minor', key: 'Minor', bars: [0, 1, 1, 0, 0], cue: '2 jari', cls: 'is-right', keyCls: 'c-right', barCls: 'r' },
  { gesture: 'Dom7', key: 'Dom7', bars: [0, 1, 1, 1, 0], cue: '3 jari', cls: 'is-right', keyCls: 'c-right', barCls: 'r' },
  { gesture: 'Maj7', key: 'Maj7', bars: [0, 1, 1, 1, 1], cue: '4 jari', cls: 'is-right', keyCls: 'c-right', barCls: 'r' },
  { gesture: 'Min7', key: 'Min7', bars: [1, 1, 1, 1, 1], cue: '5 jari', cls: 'is-right', keyCls: 'c-right', barCls: 'r' },
  { gesture: 'Sharp', key: '♯ Maj/Min', bars: [1, 1, 0, 0, 0], cue: 'J + 1/2', cls: 'is-right', keyCls: 'c-right', barCls: 'r' },
  { gesture: 'Sus4', key: 'Sus4', bars: [1, 0, 0, 0, 1], cue: 'Shaka', cls: 'is-right', keyCls: 'c-right', barCls: 'r' },
  { gesture: 'REST', key: 'Diam', bars: [0, 0, 0, 0, 0], cue: 'Kepal', cls: 'is-mute', keyStyle: { color: 'var(--off)' }, barCls: '' },
  { gesture: 'Oct', key: 'Oct ±1', bars: [1, 0, 0, 0, 0], cue: 'Jempol ↑↓', cls: 'is-oct', keyCls: 'c-ok', barCls: 'ok' }
];

const PRESETS = [
  { id: 'default_synth', label: 'Classic Synth', active: true },
  { id: 'ambient_pad', label: 'Silk Pad' },
  { id: 'electric_piano', label: 'Rhodes' },
  { id: 'cyber_brass', label: 'Analog Brass' },
  { id: 'celestial_bells', label: 'Pluck Bells' },
  { id: 'piano', label: 'Piano' },
  { id: 'bass', label: 'Bass' },
  { id: 'guitar', label: 'Gitar' }
];

const FINGERS = ['thumb', 'index', 'middle', 'ring', 'pinky'];

export default function PlayStage() {
  return (
    <div id="app">
      <header className="app-header">
        <div className="brand">
          <button id="btn-menu" className="menu-btn" type="button" aria-label="Pengaturan" aria-expanded="false" aria-controls="menu-panel">
            <svg className="ic" aria-hidden="true"><use href="#i-set" /></svg>
          </button>
          <button type="button" className="brand-link" data-go="menu" aria-label="Ke menu utama">
            <span className="mascot" data-live="1" data-mood="standby" style={{ '--m': '38px' }}>
              <img className="m-standby" src="/assets/mascot-standby.png" alt="" />
              <img className="m-grooving" src="/assets/mascot-grooving.png" alt="" />
              <img className="m-diam" src="/assets/mascot-diam.png" alt="" />
            </span>
            <h1>VocalSign</h1>
          </button>
        </div>
        <div className="header-controls">
          <span className="status-badge" id="user-chip" hidden />
          <button className="tool-btn" type="button" data-go="tutorial">Panduan</button>
          <button id="btn-signin-header" className="tool-btn" type="button" data-go="auth">Masuk</button>
          <button id="btn-signout" className="tool-btn" type="button" hidden>Keluar</button>
          <div className="status-badge" id="camera-status">
            <svg className="ic st yellow" aria-hidden="true"><use href="#i-cam" /></svg>
            <span>Kamera</span>
          </div>
          <div className="status-badge" id="audio-status">
            <svg className="ic st red" aria-hidden="true"><use href="#i-mute" /></svg>
            <span>Audio</span>
          </div>
          <button id="btn-toggle-engine" className="primary-btn">
            <span className="btn-icon"><svg className="ic" aria-hidden="true"><use href="#i-play" /></svg></span>
            <span className="btn-text">Mulai</span>
          </button>
        </div>
      </header>

      <div className="menu-panel ucd-drawer hidden" id="menu-panel" role="dialog" aria-label="Pengaturan & suara">
        <div className="drawer-tabs" role="tablist">
          <button type="button" className="drawer-tab is-active" role="tab" aria-selected="true" data-menu-tab="presets">Suara</button>
          <button type="button" className="drawer-tab" role="tab" aria-selected="false" data-menu-tab="voice">Vokal</button>
          <button type="button" className="drawer-tab" role="tab" aria-selected="false" data-menu-tab="settings">Pengaturan</button>
        </div>

        {/* TAB 1: SUARA */}
        <div className="drawer-pane" id="panel-presets" data-menu-pane="presets">
          <div className="preset-selector ucd-preset-grid">
            {PRESETS.map((p) => (
              <button key={p.id} className={`preset-btn${p.active ? ' active' : ''}`} data-preset={p.id}>
                <span className="p-dot" />
                <span className="p-name">{p.label}</span>
              </button>
            ))}
            <button className="preset-btn span-2" disabled data-preset="my_voice">
              <span className="p-dot" />
              <span className="p-name">Suara Saya</span>
              <span className="p-tag">Tab Vokal</span>
            </button>
          </div>
          <div className="cloud-box">
            <div className="cloud-row">
              <input id="preset-save-name" className="cloud-input" type="text" maxLength={80} placeholder="Simpan preset..." />
              <button id="btn-save-preset" className="tool-btn" type="button">Simpan</button>
            </div>
            <p id="preset-cloud-status" className="voice-status" role="status" />
            <div id="cloud-presets-list" className="cloud-list" />
          </div>
        </div>

        {/* TAB 2: VOKAL */}
        <div className="drawer-pane hidden" id="panel-voice" data-menu-pane="voice">
          <p className="ucd-pane-hint">Rekam satu nada suaramu untuk dimainkan sebagai chord.</p>
          <div className="voice-actions">
            <button id="btn-record" className="key amber" type="button">
              <svg className="ic" aria-hidden="true"><use href="#i-rec" /></svg> Rekam
            </button>
            <button id="btn-preview" className="key" type="button" disabled>
              <svg className="ic" aria-hidden="true"><use href="#i-play" /></svg> Putar
            </button>
          </div>
          <p id="voice-status" className="voice-status" role="status" />
          <div className="cloud-box">
            <div className="cloud-row">
              <input id="sample-save-name" className="cloud-input" type="text" maxLength={80} placeholder="Simpan suara ke cloud..." />
              <button id="btn-upload-sample" className="tool-btn" type="button" disabled>Upload</button>
            </div>
            <p id="sample-cloud-status" className="voice-status" role="status" />
            <div id="cloud-samples-list" className="cloud-list" />
          </div>
        </div>

        {/* TAB 3: PENGATURAN */}
        <div className="drawer-pane hidden" id="panel-settings" data-menu-pane="settings">
          <div className="ucd-set-row">
            <span className="ucd-set-label">Tema tampilan</span>
            <button id="btn-mode" className="tool-btn" type="button">Mode gelap</button>
          </div>
          <label className="ucd-toggle-row">
            <span className="ucd-set-label">Mode kidal<small>Tukar tangan kiri &amp; kanan</small></span>
            <input type="checkbox" id="chk-swap" className="ucd-switch" />
          </label>
          <label className="ucd-toggle-row">
            <span className="ucd-set-label">Mode keyboard<small>1–7 nada · Q W E R chord · Spasi diam</small></span>
            <input type="checkbox" id="chk-kbd" className="ucd-switch" />
          </label>
          <label className="ucd-toggle-row">
            <span className="ucd-set-label">Kurangi animasi</span>
            <input type="checkbox" id="chk-motion" className="ucd-switch" />
          </label>
          <label className="ucd-toggle-row">
            <span className="ucd-set-label">Telemetri<small>Pintasan Shift + D</small></span>
            <input type="checkbox" id="chk-telemetry" className="ucd-switch" />
          </label>
        </div>
      </div>

      <main className="stage">
        <video id="webcam-video" playsInline muted />
        <canvas id="vision-canvas" />
        <p className="stage-msg" id="stage-msg">Kamera belum aktif. Tekan Mulai, lalu izinkan akses kamera.</p>
        <p className="stage-hint hidden" id="hand-hint">Posisikan tangan di depan kamera</p>
        <div className="telemetry" id="telemetry" hidden />

        <div className="hud-top">
          <div className="hand-card left-hand-card compact-chip overlay" id="card-left-hand">
            <span className="big-note" id="left-note-display">–</span>
            <div className="chip-meta">
              <div className="chip-label"><span className="shape-dot" aria-hidden="true" /><span>KIRI</span></div>
              <div className="finger-indicators compact-bars" id="left-fingers-bar" aria-label="Jari tangan kiri">
                {FINGERS.map((f) => <span key={f} className="f-pill" data-finger={f} />)}
              </div>
            </div>
            <span id="left-hand-status" hidden />
            <span id="left-gesture-name" hidden />
            <span id="left-fingers-detail" hidden />
          </div>

          <div className="active-chord-center oled">
            <span className="mascot" data-live="1" data-mood="standby" style={{ '--m': '56px' }}>
              <img className="m-standby" src="/assets/mascot-standby.png" alt="" />
              <img className="m-grooving" src="/assets/mascot-grooving.png" alt="" />
              <img className="m-diam" src="/assets/mascot-diam.png" alt="" />
            </span>
            <div className="chord-title-pill oled-status" id="oled-status" data-mood="standby">● STANDBY</div>
            <div className="chord-name-huge" id="current-chord-name">–</div>
            <div className="chord-notes-row" id="current-chord-notes">
              <span className="note-chip empty">Tunjukkan tangan ke kamera</span>
            </div>
            <canvas id="oled-wave" width="280" height="30" aria-hidden="true" />
            <div className="sound-wave-indicator" id="sound-indicator" />
          </div>

          <div className="hand-card right-hand-card compact-chip overlay" id="card-right-hand">
            <div className="chip-meta">
              <div className="chip-label"><span>KANAN</span><span className="shape-sq" aria-hidden="true" /></div>
              <div className="finger-indicators compact-bars" id="right-fingers-bar" aria-label="Jari tangan kanan">
                {FINGERS.map((f) => <span key={f} className="f-pill" data-finger={f} />)}
              </div>
            </div>
            <span className="big-type" id="right-type-display">Major</span>
            <span id="right-hand-status" hidden />
            <span id="right-gesture-name" hidden />
            <span id="right-fingers-detail" hidden />
          </div>
        </div>

        {/* Collapsible HCI Quick Gesture Reference */}
        <button type="button" className="quick-guide-btn" id="btn-quick-guide" aria-expanded="false" aria-controls="quick-guide-drawer">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 1.5-2.5 2-2.5 3.5M12 17h.01" />
          </svg>
          Daftar gestur
        </button>

        <div className="quick-guide-drawer hci-guide hidden" id="quick-guide-drawer" role="dialog" aria-label="Panduan cepat gestur">
          <div className="hci-guide-head">
            <div className="hci-tabs" role="tablist">
              <button type="button" className="hci-tab is-active" role="tab" aria-selected="true" data-qg-tab="left">Kiri</button>
              <button type="button" className="hci-tab" role="tab" aria-selected="false" data-qg-tab="right">Kanan</button>
            </div>
            <button type="button" className="hci-close" id="btn-close-guide" aria-label="Tutup daftar gestur">×</button>
          </div>

          <ul className="hci-list" id="tab-left-content" data-qg-pane="left" aria-label="Gestur tangan kiri">
            {LEFT_ROWS.map((r) => (
              <li key={r.gesture} className="gesture-item hci-row" data-gesture={r.gesture}>
                <strong className="hci-key c-left">{r.key}</strong>
                <span className="fbars">
                  {r.bars.map((on, i) => <i key={i} className={`fb${on ? ' l' : ''}`} />)}
                </span>
                <span className="hci-cue">{r.cue}</span>
              </li>
            ))}
          </ul>

          <ul className="hci-list hidden" id="tab-right-content" data-qg-pane="right" aria-label="Gestur tangan kanan">
            {RIGHT_ROWS.map((r) => (
              <li key={r.gesture} className={`gesture-item hci-row ${r.cls}`} data-gesture={r.gesture}>
                <strong className={`hci-key${r.keyCls ? ` ${r.keyCls}` : ''}`} style={r.keyStyle}>{r.key}</strong>
                <span className="fbars">
                  {r.bars.map((on, i) => <i key={i} className={`fb${on && r.barCls ? ` ${r.barCls}` : ''}`} />)}
                </span>
                <span className="hci-cue">{r.cue}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="knob-dock overlay" id="knob-dock">
          <div className="sliders-grid">
            <div className="slider-group">
              <div className="slider-header"><label htmlFor="slider-cutoff">Filter cutoff</label><span id="cutoff-val">3200 Hz</span></div>
              <input type="range" id="slider-cutoff" min="0" max="1" step="0.01" defaultValue="0.65" />
            </div>
            <div className="slider-group">
              <div className="slider-header"><label htmlFor="slider-reverb">Reverb</label><span id="reverb-val">35%</span></div>
              <input type="range" id="slider-reverb" min="0" max="0.9" step="0.01" defaultValue="0.35" />
            </div>
            <div className="slider-group">
              <div className="slider-header"><label htmlFor="slider-volume">Volume</label><span id="vol-val">0 dB</span></div>
              <input type="range" id="slider-volume" min="-30" max="4" step="1" defaultValue="-2" />
            </div>
            <div className="slider-group">
              <div className="slider-header"><label htmlFor="slider-octave">Octave</label><span id="octave-val">3</span></div>
              <input type="range" id="slider-octave" min="2" max="4" step="1" defaultValue="3" />
            </div>
          </div>
        </div>

        <div className="piano-section overlay">
          <div className="piano-header" hidden>
            <span className="piano-title">Nada yang dimainkan</span>
            <div className="octave-control">
              <button id="btn-oct-down" className="tool-btn" aria-label="Turunkan oktaf">−</button>
              <span id="oct-display" className="oct-val">Octave: 3</span>
              <button id="btn-oct-up" className="tool-btn" aria-label="Naikkan oktaf">+</button>
            </div>
          </div>
          <div className="piano-keys" id="piano-strip" />
        </div>
      </main>
    </div>
  );
}

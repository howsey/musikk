import React, { useState, useMemo } from 'react';
import { EVAL_CONDITIONS, EVAL_CLASSES, EVAL_DATA } from '../../evalMetricsData.js';

export default function EvalDashboard() {
  const [activeHand, setActiveHand] = useState('left');
  const [hoveredCell, setHoveredCell] = useState(null);

  const isRight = activeHand === 'right';
  const labels = EVAL_CLASSES[activeHand];
  const cols = useMemo(() => [...labels, 'OOD'], [labels]);

  const agg = useMemo(() => {
    const conds = EVAL_CONDITIONS.map((c) => EVAL_DATA.conditions[c.key][activeHand]);
    const nCond = conds.length;
    const avg = (k) => conds.reduce((s, d) => s + d[k], 0) / nCond;
    const rows = conds[0].cm.length;
    const colLen = conds[0].cm[0].length;
    const cmSum = Array.from({ length: rows }, (_, r) =>
      Array.from({ length: colLen }, (_, c) => conds.reduce((s, d) => s + d.cm[r][c], 0))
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
  }, [activeHand]);

  const accent = isRight ? 'var(--right)' : 'var(--left)';
  const errAccent = isRight ? 'var(--off)' : 'var(--right)';
  const lossBarWidth = Math.max(8, Math.min(100, (agg.loss / 0.56) * 100)).toFixed(1);

  // Per-class SVG chart geometry
  const leftX = 46;
  const rightX = 524;
  const topY = 24;
  const botY = 186;
  const minVal = 75;
  const valToY = (v) => botY - ((Math.max(minVal, Math.min(100, v)) - minVal) / (100 - minVal)) * (botY - topY);
  const slotW = (rightX - leftX) / labels.length;
  const barW = Math.min(34, slotW * 0.56);
  const y90 = valToY(90);
  const y80 = valToY(80);
  const yAvg = valToY(agg.accuracy);

  return (
    <section className="lp-section lp-section-seamless lp-section-last" id="akurasi" aria-labelledby="akurasi-title">
      <div className="eval-head-row">
        <div className="lp-sec-head">
          <span className="lp-eyebrow">Akurasi</span>
          <h2 className="lp-sec-title" id="akurasi-title">Evaluasi model</h2>
        </div>

        <div className="eval-controls" aria-label="Pilih tangan">
          <div className="eval-seg" role="tablist" aria-label="Pilih tangan">
            <button
              type="button"
              className={`eval-seg-btn${!isRight ? ' is-active' : ''}`}
              role="tab"
              aria-selected={!isRight}
              onClick={() => { setActiveHand('left'); setHoveredCell(null); }}
            >
              Kiri · 7
            </button>
            <button
              type="button"
              className={`eval-seg-btn${isRight ? ' is-active' : ''}`}
              role="tab"
              aria-selected={isRight}
              onClick={() => { setActiveHand('right'); setHoveredCell(null); }}
            >
              Kanan · 11
            </button>
          </div>
        </div>
      </div>

      {/* 5 Visual KPI Cards */}
      <div className="eval-kpi-grid" aria-live="polite">
        <article className="eval-kpi-card">
          <div className="eval-kpi-top">
            <span className="eval-kpi-name">Accuracy</span>
            <span className="eval-kpi-tag">↑</span>
          </div>
          <strong className="eval-kpi-val">{agg.accuracy.toFixed(2)}%</strong>
          <div className="eval-kpi-track">
            <span className={`eval-kpi-fill${isRight ? ' is-right' : ''}`} style={{ width: `${agg.accuracy.toFixed(2)}%` }} />
          </div>
          <span className="eval-kpi-hint">Prediksi tepat</span>
        </article>

        <article className="eval-kpi-card">
          <div className="eval-kpi-top">
            <span className="eval-kpi-name">Precision</span>
            <span className="eval-kpi-tag">↑</span>
          </div>
          <strong className="eval-kpi-val">{agg.precision.toFixed(2)}%</strong>
          <div className="eval-kpi-track">
            <span className={`eval-kpi-fill${isRight ? ' is-right' : ''}`} style={{ width: `${agg.precision.toFixed(2)}%` }} />
          </div>
          <span className="eval-kpi-hint">Positif akurat</span>
        </article>

        <article className="eval-kpi-card">
          <div className="eval-kpi-top">
            <span className="eval-kpi-name">Recall</span>
            <span className="eval-kpi-tag">↑</span>
          </div>
          <strong className="eval-kpi-val">{agg.recall.toFixed(2)}%</strong>
          <div className="eval-kpi-track">
            <span className={`eval-kpi-fill${isRight ? ' is-right' : ''}`} style={{ width: `${agg.recall.toFixed(2)}%` }} />
          </div>
          <span className="eval-kpi-hint">Gestur tertangkap</span>
        </article>

        <article className="eval-kpi-card">
          <div className="eval-kpi-top">
            <span className="eval-kpi-name">F1-Score</span>
            <span className="eval-kpi-tag is-ok">↑</span>
          </div>
          <strong className="eval-kpi-val c-ok">{agg.f1.toFixed(2)}%</strong>
          <div className="eval-kpi-track">
            <span className="eval-kpi-fill is-ok" style={{ width: `${agg.f1.toFixed(2)}%` }} />
          </div>
          <span className="eval-kpi-hint">Keseimbangan</span>
        </article>

        <article className="eval-kpi-card is-loss">
          <div className="eval-kpi-top">
            <span className="eval-kpi-name">Loss</span>
            <span className="eval-kpi-tag is-loss">Log-Loss ↓</span>
          </div>
          <strong className="eval-kpi-val">{agg.loss.toFixed(4)}</strong>
          <div className="eval-kpi-track">
            <span className="eval-kpi-fill is-loss" style={{ width: `${lossBarWidth}%` }} />
          </div>
          <span className="eval-kpi-hint">Kesalahan prediksi</span>
        </article>
      </div>

      {/* 2 Visual Panels: Confusion Matrix & Per-Class Bar Chart */}
      <div className="eval-vis-grid">
        <div className={`acc-panel eval-cm-panel${isRight ? ' is-right' : ''}`}>
          <div className="chart-head">
            <h3>Confusion Matrix</h3>
            <span className={`chart-pill${isRight ? ' is-right' : ''}`}>
              {labels.length} × {cols.length} · {isRight ? 'Tangan Kanan' : 'Tangan Kiri'}
            </span>
          </div>
          <div className="eval-cm-scroll">
            <div
              className={`eval-cm-grid${isRight ? ' is-right' : ''}`}
              role="grid"
              aria-label="Confusion Matrix"
              style={{ gridTemplateColumns: `42px repeat(${cols.length}, minmax(0, 1fr))` }}
            >
              <span className="cm-hdr row-lbl">Asli</span>
              {cols.map((col, ci) => (
                <span key={col} className={`cm-hdr${ci === cols.length - 1 ? ' ood-lbl' : ''}`}>
                  {col}
                </span>
              ))}

              {agg.cm.map((row, ri) => {
                const rowTot = row.reduce((a, b) => a + b, 0) || 1;
                return (
                  <React.Fragment key={labels[ri]}>
                    <span className="cm-hdr row-lbl">{labels[ri]}</span>
                    {row.map((cnt, ci) => {
                      const isDiag = ri === ci;
                      const pct = (cnt / rowTot) * 100;
                      let cls = 'cm-cell';
                      let bg;
                      if (isDiag && cnt > 0) {
                        cls += ' is-diag';
                        const mix = Math.round(52 + Math.min(48, (pct / 100) * 48));
                        bg = `color-mix(in srgb, ${accent} ${mix}%, var(--panel))`;
                      } else if (cnt > 0) {
                        cls += ' is-err';
                        const mix = Math.round(18 + Math.min(54, (cnt / 140) * 54));
                        bg = `color-mix(in srgb, ${errAccent} ${mix}%, var(--panel))`;
                      }
                      const info = { trueLbl: labels[ri], predLbl: cols[ci], cnt, rowTot, pct };
                      return (
                        <button
                          key={`${ri}-${ci}`}
                          type="button"
                          className={cls}
                          style={bg ? { background: bg } : undefined}
                          onMouseEnter={() => setHoveredCell(info)}
                          onFocus={() => setHoveredCell(info)}
                          onMouseLeave={() => setHoveredCell(null)}
                          onBlur={() => setHoveredCell(null)}
                        >
                          {cnt > 0 ? cnt : '·'}
                        </button>
                      );
                    })}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
          <div className="eval-cm-foot">
            <span className="eval-cm-inspect">
              {hoveredCell ? (
                <>
                  Asli <strong>{hoveredCell.trueLbl}</strong> → Prediksi <strong>{hoveredCell.predLbl}</strong> ·{' '}
                  <strong>{hoveredCell.cnt}</strong>/{hoveredCell.rowTot} ({hoveredCell.pct.toFixed(1)}%)
                </>
              ) : (
                'Arahkan ke kotak untuk lihat detail kelas'
              )}
            </span>
            <div className="eval-cm-swatches" aria-hidden="true">
              <span className="cm-sw hit">Tepat</span>
              <span className="cm-sw ood">OOD / Salah</span>
            </div>
          </div>
        </div>

        <div className={`acc-panel eval-trend-panel${isRight ? ' is-right' : ''}`}>
          <div className="chart-head">
            <h3>Akurasi per gestur</h3>
            <span className={`chart-pill${isRight ? ' is-right' : ''}`}>
              Akurasi {agg.accuracy.toFixed(1)}%
            </span>
          </div>
          <svg className="eval-trend-svg" viewBox="0 0 540 226" fill="none" role="img" aria-label="Grafik akurasi per gestur">
            <line x1={leftX} y1={topY} x2={rightX} y2={topY} className="c-grid" />
            <text x={leftX - 8} y={topY + 4} textAnchor="end" className="c-axis">100%</text>
            <line x1={leftX} y1={y90} x2={rightX} y2={y90} stroke="var(--ok)" strokeOpacity="0.48" strokeWidth="1.2" strokeDasharray="4 4" />
            <text x={leftX - 8} y={y90 + 4} textAnchor="end" className="c-axis-ok">90%</text>
            <line x1={leftX} y1={y80} x2={rightX} y2={y80} className="c-grid" />
            <text x={leftX - 8} y={y80 + 4} textAnchor="end" className="c-axis">80%</text>
            <line x1={leftX} y1={botY} x2={rightX} y2={botY} className="c-grid" />

            {agg.perClassAcc.map((acc, i) => {
              const cx = leftX + slotW * (i + 0.5);
              const y = valToY(acc);
              const h = Math.max(4, botY - y);
              return (
                <g key={labels[i]}>
                  <rect x={cx - barW / 2} y={y} width={barW} height={h} rx="6" fill={accent} fillOpacity="0.82" />
                  <text x={cx} y={y - 6} textAnchor="middle" className="c-val" style={{ fontSize: isRight ? '9.5px' : '11px' }}>
                    {acc.toFixed(0)}%
                  </text>
                  <text x={cx} y={botY + 18} textAnchor="middle" className="c-xlab" style={{ fontSize: isRight ? '10.5px' : '12px' }}>
                    {labels[i]}
                  </text>
                </g>
              );
            })}

            <line x1={leftX} y1={yAvg} x2={rightX} y2={yAvg} stroke={accent} strokeOpacity="0.7" strokeWidth="1.4" strokeDasharray="3 3" />
          </svg>
          <div className="eval-meta-pills">
            <span className="eval-meta-pill"><strong>95.9%</strong> Tolak gerak acak</span>
            <span className="eval-meta-pill"><strong>21.600</strong> Sampel uji</span>
            <span className="eval-meta-pill"><strong>Simulasi 3D</strong> Benchmark</span>
          </div>
        </div>
      </div>
    </section>
  );
}

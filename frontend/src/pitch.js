// Pure helpers for the voice sampler (no dependencies, testable in Node).
export function trim(data, maxLen) {
  let pk = 0;
  for (const v of data) pk = Math.max(pk, Math.abs(v));
  if (pk < 0.01) return new Float32Array(0);
  const thr = pk * 0.1;
  let s = 0, e = data.length - 1;
  while (s < e && Math.abs(data[s]) < thr) s++;
  while (e > s && Math.abs(data[e]) < thr) e--;
  return Float32Array.from(data.subarray(s, Math.min(e + 1, s + maxLen)));
}

// Autocorrelation pitch detection; returns Hz or null when there is no clear pitch.
export function detectPitch(data, sr) {
  const minLag = Math.floor(sr / 800), maxLag = Math.floor(sr / 70);
  const N = Math.min(4096, data.length - maxLag);
  if (N < 1024) return null;
  const s = Math.floor((data.length - N - maxLag) / 2);
  let e0 = 0;
  for (let i = 0; i < N; i++) e0 += data[s + i] * data[s + i];
  if (e0 < 1e-6) return null;
  const r = new Float32Array(maxLag + 2);
  let max = 0;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let c = 0, e1 = 0;
    for (let i = 0; i < N; i++) { c += data[s + i] * data[s + i + lag]; e1 += data[s + i + lag] * data[s + i + lag]; }
    r[lag] = c / Math.sqrt(e0 * e1 + 1e-12);
    if (r[lag] > max) max = r[lag];
  }
  if (max < 0.6) return null;
  for (let lag = minLag + 1; lag < maxLag; lag++) {
    if (r[lag] >= 0.92 * max && r[lag] >= r[lag - 1] && r[lag] >= r[lag + 1]) return sr / lag; // first strong peak = fundamental
  }
  return null;
}

export function fade(o, sr) {
  const n = Math.min(Math.floor(sr * 0.01), o.length >> 1);
  for (let i = 0; i < n; i++) { const g = i / n; o[i] *= g; o[o.length - 1 - i] *= g; }
}

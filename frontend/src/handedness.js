// Single source of truth for "is this the user's left hand?".
// MediaPipe labels assume a mirrored image; webcams differ, so the swap is user-switchable.
let swap = true;
try { const v = localStorage.getItem('aether-swap'); if (v !== null) swap = v === '1'; } catch (e) { /* storage blocked */ }

export const getSwap = () => swap;
export function setSwap(v) {
  swap = v;
  try { localStorage.setItem('aether-swap', v ? '1' : '0'); } catch (e) { /* storage blocked */ }
}
export const isUserLeft = (label) => (label === 'Left') !== swap;

// Screen router: landing -> auth -> menu -> app, plus tutorial.
const $ = (id) => document.getElementById(id);
const root = document.documentElement;
let prev = 'landing';

export function go(screen) {
  const signedIn = !!localStorage.getItem('aether-session');
  if ((screen === 'menu' || screen === 'app') && !signedIn) screen = 'auth';
  if (root.dataset.screen !== screen) prev = root.dataset.screen || 'landing';
  root.dataset.screen = screen;
  if (screen === 'auth') $('si-email').focus();
  window.scrollTo(0, 0);
}

document.addEventListener('click', (e) => {
  const to = e.target.closest('[data-go]');
  if (to) { go(to.dataset.go); return; }
  if (e.target.closest('[data-back]')) go(prev === 'tutorial' ? 'landing' : prev);
});

// animated topographic line art for the landing page (flat strokes, no glow)
const NS = 'http://www.w3.org/2000/svg';
const contour = $('contour');
const rings = Array.from({ length: 14 }, (_, i) => {
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('fill', 'none');
  p.setAttribute('stroke', i % 3 ? '#97AFFD' : '#FF9F43');
  p.setAttribute('stroke-opacity', (1 - i / 16).toFixed(2));
  p.setAttribute('stroke-width', '1.5');
  contour.appendChild(p);
  return p;
});
function drawContour(t) {
  const ph = t * 0.35;
  rings.forEach((p, i) => {
    const r = (20 + i * 16) * (1 + 0.03 * Math.sin(t * 0.8 + i * 0.25));
    let d = '';
    for (let a = 0; a <= 64; a++) {
      const th = (a / 64) * Math.PI * 2;
      const k = 1 + 0.18 * Math.sin(3 * th + i * 0.35 + ph) + 0.1 * Math.sin(5 * th - i * 0.2 - ph * 1.3) + 0.05 * Math.sin(2 * th + ph * 0.6);
      d += (a ? 'L' : 'M') + (300 + r * k * Math.cos(th) * 1.1).toFixed(1) + ' ' + (250 + r * k * Math.sin(th)).toFixed(1);
    }
    p.setAttribute('d', d + 'Z');
  });
}
drawContour(0);
(function loop(ts) {
  if (root.dataset.screen === 'landing' && !root.dataset.reduced) drawContour(ts / 1000);
  requestAnimationFrame(loop);
})(0);

// tutorial reuses the gesture lists from the app
$('tut-left').append($('tab-left-content').querySelector('.gesture-list').cloneNode(true));
$('tut-right').append($('tab-right-content').querySelector('.gesture-list').cloneNode(true));

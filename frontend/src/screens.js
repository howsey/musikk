// Screen router: landing -> auth -> menu -> app, plus tutorial.
import { getAuthSession } from './api.js';

const $ = (id) => document.getElementById(id);
const root = document.documentElement;
let prev = 'landing';
let spotlightTimer = null;
let toastTimer = null;

export function getPreviousScreen() {
  return prev;
}

export function showToast(message, durationMs = 3200) {
  const el = $('app-toast');
  if (!el || !message) return;
  clearTimeout(toastTimer);
  el.textContent = message;
  el.hidden = false;
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, durationMs);
}

export function go(screen) {
  const signedIn = !!getAuthSession();
  if (screen === 'menu' && !signedIn) screen = 'landing';
  if (root.dataset.screen !== screen) prev = root.dataset.screen || 'landing';
  root.dataset.screen = screen;
  if (screen === 'auth') {
    const emailEl = $('si-email');
    if (emailEl) emailEl.focus();
  }
  if (screen === 'landing') {
    const landingEl = $('landing');
    if (landingEl) landingEl.scrollTop = 0;
  }
  if (screen === 'tutorial') {
    const tutEl = $('tutorial');
    if (tutEl) tutEl.scrollTop = 0;
  }
  window.scrollTo(0, 0);
}

function spotlightFeature(targetId) {
  const cards = targetId === 'fitur'
    ? Array.from(document.querySelectorAll('#fitur .feature-card'))
    : Array.from(document.querySelectorAll(`#${targetId} .feature-card`));
  document.querySelectorAll('#fitur .feature-card.is-spotlight').forEach((el) => el.classList.remove('is-spotlight'));
  clearTimeout(spotlightTimer);
  const target = $(targetId);
  if (target) {
    target.scrollIntoView({ behavior: root.dataset.reduced ? 'auto' : 'smooth', block: 'nearest' });
  }
  cards.forEach((el) => el.classList.add('is-spotlight'));
  spotlightTimer = setTimeout(() => {
    cards.forEach((el) => el.classList.remove('is-spotlight'));
  }, 1500);
}

document.addEventListener('click', (e) => {
  const scrollTopBtn = e.target.closest('[data-scroll-top]');
  if (scrollTopBtn) {
    const landingEl = $('landing');
    if (landingEl) landingEl.scrollTo({ top: 0, behavior: root.dataset.reduced ? 'auto' : 'smooth' });
    return;
  }
  const spot = e.target.closest('[data-spotlight]');
  if (spot) {
    e.preventDefault();
    spotlightFeature(spot.dataset.spotlight);
    return;
  }
  const navLink = e.target.closest('[data-nav]');
  if (navLink) {
    e.preventDefault();
    const secId = navLink.dataset.nav;
    const landingEl = $('landing');
    if (root.dataset.screen !== 'landing') go('landing');
    if (secId === 'home') {
      if (landingEl) landingEl.scrollTo({ top: 0, behavior: root.dataset.reduced ? 'auto' : 'smooth' });
    } else {
      const targetSec = $(secId);
      if (targetSec) targetSec.scrollIntoView({ behavior: root.dataset.reduced ? 'auto' : 'smooth', block: 'start' });
    }
    return;
  }
  const to = e.target.closest('[data-go]');
  if (to) {
    const panel = to.dataset.panel;
    go(to.dataset.go);
    if (panel) {
      requestAnimationFrame(() => {
        window.dispatchEvent(new CustomEvent('vocalsign:open-panel', { detail: panel }));
      });
    }
    return;
  }
  if (e.target.closest('[data-back]')) {
    const current = root.dataset.screen;
    const fallback = current === 'auth' || current === 'tutorial' ? 'landing' : prev;
    go(prev === current ? fallback : prev);
  }
});

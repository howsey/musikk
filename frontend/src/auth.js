// Sign in / sign up gate. Accounts live in this browser's localStorage only (no server).
import { go } from './screens.js';
const $ = (id) => document.getElementById(id);
const USERS = 'aether-users', SESSION = 'aether-session';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^08\d{8,11}$/; // Indonesian mobile: 08 + 8-11 digits, e.g. 082223516687

const root = document.documentElement, app = $('app'), auth = $('auth');
const enc = new TextEncoder();
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0));

async function hashPassword(password, salt) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 210000, hash: 'SHA-256' }, key, 256));
}
const loadUsers = () => { try { return JSON.parse(localStorage.getItem(USERS)) || {}; } catch (e) { return {}; } };

function showUser(email, user) {
  $('user-chip').textContent = `Halo, ${user.name.split(' ')[0]}`;
  $('user-chip').hidden = false;
  $('btn-signout').hidden = false;
  $('menu-greeting').textContent = `Halo, ${user.name.split(' ')[0]}!`;
}
function setErr(id, msg) {
  document.querySelector(`[data-err="${id}"]`).textContent = msg || '';
  $(id).setAttribute('aria-invalid', msg ? 'true' : 'false');
}
function enter(email, user) {
  localStorage.setItem(SESSION, email);
  document.querySelectorAll('.auth input').forEach(i => { i.value = ''; });
  showUser(email, user);
  go('menu');
}
function showForm(which) {
  $('form-signin').hidden = which !== 'signin';
  $('form-signup').hidden = which !== 'signup';
  (which === 'signin' ? $('si-email') : $('su-name')).focus();
}
function guard(errorId) {
  if (!window.crypto || !crypto.subtle) { $(errorId).textContent = 'Buka halaman ini lewat localhost atau HTTPS agar kata sandi bisa diamankan.'; return false; }
  $(errorId).textContent = '';
  return true;
}

$('form-signup').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!guard('su-error')) return;
  const name = $('su-name').value.trim().replace(/\s+/g, ' ');
  const email = $('su-email').value.trim().toLowerCase();
  const pass = $('su-pass').value;
  const phone = $('su-phone').value.replace(/[\s-]/g, '');
  const errs = {
    'su-name': name ? '' : 'Nama lengkap wajib diisi.',
    'su-email': EMAIL.test(email) ? '' : 'Format email tidak valid.',
    'su-pass': pass.length >= 8 ? '' : 'Kata sandi minimal 8 karakter.',
    'su-phone': PHONE.test(phone) ? '' : 'Nomor HP harus diawali 08 dan 10–13 digit, contoh 082223516687.'
  };
  Object.entries(errs).forEach(([id, m]) => setErr(id, m));
  if (Object.values(errs).some(Boolean)) return;
  const btn = e.submitter; btn.disabled = true;
  try {
    const users = loadUsers();
    if (users[email]) { setErr('su-email', 'Email ini sudah terdaftar. Silakan masuk.'); return; }
    const salt = crypto.getRandomValues(new Uint8Array(16));
    users[email] = { name, phone, salt: b64(salt), hash: await hashPassword(pass, salt) };
    localStorage.setItem(USERS, JSON.stringify(users));
    enter(email, users[email]);
  } catch (err) {
    $('su-error').textContent = 'Akun tidak bisa disimpan. Pastikan penyimpanan browser aktif (bukan mode privat).';
  } finally { btn.disabled = false; }
});

$('form-signin').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!guard('si-error')) return;
  const email = $('si-email').value.trim().toLowerCase();
  const pass = $('si-pass').value;
  setErr('si-email', EMAIL.test(email) ? '' : 'Format email tidak valid.');
  setErr('si-pass', pass ? '' : 'Kata sandi wajib diisi.');
  if (!EMAIL.test(email) || !pass) return;
  const btn = e.submitter; btn.disabled = true;
  try {
    const user = loadUsers()[email];
    const ok = user && (await hashPassword(pass, unb64(user.salt))) === user.hash;
    if (!ok) { $('si-error').textContent = 'Email atau kata sandi salah.'; return; }
    enter(email, user);
  } finally { btn.disabled = false; }
});

document.querySelectorAll('[data-show]').forEach(b => b.addEventListener('click', () => showForm(b.dataset.show)));
document.querySelectorAll('.pw-toggle').forEach(b => b.addEventListener('click', () => {
  const input = b.previousElementSibling, show = input.type === 'password';
  input.type = show ? 'text' : 'password';
  b.textContent = show ? 'Sembunyi' : 'Lihat';
  b.setAttribute('aria-pressed', String(show));
}));
const signOut = () => { localStorage.removeItem(SESSION); location.reload(); };
$('btn-signout').addEventListener('click', signOut);
$('menu-signout').addEventListener('click', signOut);

const email = localStorage.getItem(SESSION), user = email && loadUsers()[email];
if (user) { showUser(email, user); go('menu'); }
else { localStorage.removeItem(SESSION); go('landing'); }

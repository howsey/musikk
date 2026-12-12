// Supabase-backed Auth UI connected to Express backend (/api/auth/*)
// Validation rules mirror backend/src/routes/auth.js 1:1.
import { go, getPreviousScreen, showToast } from './screens.js';
import {
  apiFetch,
  getAuthSession,
  setAuthSession,
  clearAuthSession,
  getVisitorId,
  getTrackingSessionId,
  setTrackingSessionId,
  syncTrackingFromResponse,
  initTracking,
  startTrackingSession
} from './api.js';

const $ = (id) => document.getElementById(id);

// Exact validation parity with backend/src/routes/auth.js
const GMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@gmail\.com$/;
const PHONE_ID_REGEX = /^0[0-9]{9,14}$/;
const PASSWORD_UPPER_REGEX = /[A-Z]/;
const PASSWORD_LOWER_REGEX = /[a-z]/;
const PASSWORD_DIGIT_REGEX = /[0-9]/;

function validateFullName(name) {
  if (!name) return 'Nama lengkap wajib diisi.';
  if (name.length > 100) return 'Nama lengkap maksimal 100 karakter.';
  return '';
}

function validateEmail(email) {
  if (!email) return 'Email wajib diisi.';
  if (!GMAIL_REGEX.test(email)) {
    return 'Email wajib menggunakan domain @gmail.com (contoh: nama@gmail.com).';
  }
  return '';
}

function validatePhone(rawPhone) {
  const phone = rawPhone.replace(/[\s-]/g, '');
  if (!phone) return 'Nomor HP wajib diisi.';
  if (phone.startsWith('+62') || phone.startsWith('62')) {
    return 'Nomor HP harus diawali angka 0, bukan +62 atau 62 (contoh: 081234567890).';
  }
  if (/[^0-9]/.test(phone)) {
    return 'Nomor HP hanya boleh berisi angka saja tanpa spasi atau simbol.';
  }
  if (!phone.startsWith('0')) {
    return 'Nomor HP harus diawali dengan angka 0.';
  }
  if (!PHONE_ID_REGEX.test(phone)) {
    return 'Nomor HP harus terdiri dari 10 sampai 15 digit angka dan diawali angka 0.';
  }
  return '';
}

function validatePassword(password) {
  if (!password || password.length < 8) {
    return 'Kata sandi minimal 8 karakter.';
  }
  if (
    !PASSWORD_UPPER_REGEX.test(password) ||
    !PASSWORD_LOWER_REGEX.test(password) ||
    !PASSWORD_DIGIT_REGEX.test(password)
  ) {
    return 'Kata sandi wajib mengandung minimal 1 huruf besar, 1 huruf kecil, dan 1 angka.';
  }
  return '';
}

function displayNameOf(user) {
  const full = (user?.full_name || '').trim();
  if (full) return full.split(/\s+/)[0];
  if (user?.email) return user.email.split('@')[0];
  return 'Pengguna';
}

function showUser(user) {
  const first = displayNameOf(user);
  $('user-chip').textContent = `Halo, ${first}`;
  $('user-chip').hidden = false;
  $('btn-signout').hidden = false;
  const signInHeader = $('btn-signin-header');
  if (signInHeader) signInHeader.hidden = true;
  $('menu-greeting').textContent = `Halo, ${first}!`;
}

function showGuest() {
  $('user-chip').hidden = true;
  $('user-chip').textContent = '';
  $('btn-signout').hidden = true;
  const signInHeader = $('btn-signin-header');
  if (signInHeader) signInHeader.hidden = false;
  $('menu-greeting').textContent = 'Halo!';
}

function setErr(id, msg) {
  const errEl = document.querySelector(`[data-err="${id}"]`);
  if (errEl) errEl.textContent = msg || '';
  const input = $(id);
  if (input) input.setAttribute('aria-invalid', msg ? 'true' : 'false');
}

function clearFormMessages() {
  $('si-error').textContent = '';
  $('su-error').textContent = '';
  const notice = $('su-notice');
  if (notice) notice.textContent = '';
}

function enterAuthenticated(data, source = 'login') {
  const cameFromApp = getPreviousScreen() === 'app';
  setAuthSession({
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
    expires_at: data.session.expires_at,
    user: data.user
  });
  syncTrackingFromResponse(data.tracking);
  document.querySelectorAll('.auth input').forEach((i) => {
    i.value = '';
    i.setAttribute('aria-invalid', 'false');
  });
  document.querySelectorAll('.field-err').forEach((e) => {
    e.textContent = '';
  });
  clearFormMessages();
  showUser(data.user);

  const first = displayNameOf(data.user);
  // Hybrid UX:
  // - Login (returning user) OR Guest signing in/up from inside the studio -> straight to studio (#app)
  // - Brand-new Sign Up from Landing/Tutorial -> warm welcome hub (#menu) with Tutorial shortcut
  if (cameFromApp || source === 'login') {
    go('app');
    showToast(
      source === 'signup'
        ? `Akun siap, ${first}! Sekarang kamu bisa simpan preset & suara ke cloud.`
        : `Selamat datang kembali, ${first}!`
    );
  } else {
    go('menu');
    showToast(`Akun berhasil dibuat. Selamat datang, ${first}!`);
  }
}

function showForm(which) {
  $('form-signin').hidden = which !== 'signin';
  $('form-signup').hidden = which !== 'signup';
  clearFormMessages();
  (which === 'signin' ? $('si-email') : $('su-name')).focus();
}

$('form-signup').addEventListener('submit', async (e) => {
  e.preventDefault();
  clearFormMessages();

  const fullName = $('su-name').value.trim().replace(/\s+/g, ' ');
  const email = $('su-email').value.trim().toLowerCase();
  const password = $('su-pass').value;
  const rawPhone = $('su-phone').value.trim();
  const normalizedPhone = rawPhone.replace(/[\s-]/g, '');

  const errs = {
    'su-name': validateFullName(fullName),
    'su-email': validateEmail(email),
    'su-pass': validatePassword(password),
    'su-phone': validatePhone(rawPhone)
  };
  Object.entries(errs).forEach(([id, msg]) => setErr(id, msg));
  if (Object.values(errs).some(Boolean)) return;

  const btn = e.submitter;
  if (btn) btn.disabled = true;
  try {
    const payload = {
      full_name: fullName,
      email,
      password,
      phone: normalizedPhone,
      visitor_id: getVisitorId()
    };
    const trackingSessionId = getTrackingSessionId();
    if (trackingSessionId) payload.session_id = trackingSessionId;

    const data = await apiFetch('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload)
    });

    if (data?.session?.access_token) {
      enterAuthenticated(data, 'signup');
    } else {
      const notice = $('su-notice');
      if (notice) {
        notice.textContent =
          data?.message || 'Registrasi berhasil! Silakan cek email untuk verifikasi akun sebelum masuk.';
      }
      document.querySelectorAll('#form-signup input').forEach((i) => {
        i.value = '';
      });
    }
  } catch (err) {
    $('su-error').textContent = err.message || 'Gagal mendaftar. Coba lagi.';
  } finally {
    if (btn) btn.disabled = false;
  }
});

$('form-signin').addEventListener('submit', async (e) => {
  e.preventDefault();
  clearFormMessages();

  const email = $('si-email').value.trim().toLowerCase();
  const password = $('si-pass').value;

  const emailErr = validateEmail(email);
  const passErr = password ? '' : 'Kata sandi wajib diisi.';
  setErr('si-email', emailErr);
  setErr('si-pass', passErr);
  if (emailErr || passErr) return;

  const btn = e.submitter;
  if (btn) btn.disabled = true;
  try {
    const payload = {
      email,
      password,
      visitor_id: getVisitorId()
    };
    const trackingSessionId = getTrackingSessionId();
    if (trackingSessionId) payload.session_id = trackingSessionId;

    const data = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload)
    });

    if (data?.session?.access_token) {
      enterAuthenticated(data, 'login');
    } else {
      $('si-error').textContent = 'Gagal memulai sesi login. Coba lagi.';
    }
  } catch (err) {
    $('si-error').textContent = err.message || 'Email atau kata sandi salah.';
  } finally {
    if (btn) btn.disabled = false;
  }
});

document.querySelectorAll('[data-show]').forEach((b) =>
  b.addEventListener('click', () => showForm(b.dataset.show))
);

document.querySelectorAll('.pw-toggle').forEach((b) =>
  b.addEventListener('click', () => {
    const input = b.previousElementSibling;
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    b.textContent = show ? 'Sembunyi' : 'Lihat';
    b.setAttribute('aria-pressed', String(show));
  })
);

async function signOut() {
  try {
    const body = { visitor_id: getVisitorId() };
    const trackingSessionId = getTrackingSessionId();
    if (trackingSessionId) body.session_id = trackingSessionId;

    if (getAuthSession()?.access_token) {
      await apiFetch('/api/auth/logout', {
        method: 'POST',
        body: JSON.stringify(body)
      });
    }
  } catch {
    // Tetap logout lokal meski server tidak terjangkau
  } finally {
    clearAuthSession();
    setTrackingSessionId(null);
    showGuest();
    go('landing');
    showToast('Kamu sudah keluar dari akun.');
    startTrackingSession();
  }
}

$('btn-signout').addEventListener('click', signOut);
$('menu-signout').addEventListener('click', signOut);

// Bootstrap: verify existing token with /api/auth/me and start Guest/Registered tracking
async function bootstrapAuth() {
  const existing = getAuthSession();
  if (existing?.access_token) {
    if (existing.user) showUser(existing.user);
    try {
      const data = await apiFetch('/api/auth/me');
      if (data?.user) {
        setAuthSession({ ...existing, user: data.user });
        showUser(data.user);
      }
      initTracking();
      return;
    } catch (err) {
      if (err.status === 401) {
        clearAuthSession();
        showGuest();
        go('landing');
      }
      // Jika hanya error jaringan, biarkan user tetap bisa lanjut
    }
  } else {
    showGuest();
  }
  initTracking();
}

bootstrapAuth();

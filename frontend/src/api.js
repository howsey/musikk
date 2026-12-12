// Shared API client, auth session persistence, and Guest/Registered tracking for VocalSign
const AUTH_STORAGE_KEY = 'vocalsign-auth-session';
const VISITOR_STORAGE_KEY = 'vocalsign-visitor-id';
const TRACKING_SESSION_KEY = 'vocalsign-tracking-session-id';
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function generateUuid() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function getVisitorId() {
  try {
    const existing = localStorage.getItem(VISITOR_STORAGE_KEY);
    if (existing && UUID_REGEX.test(existing)) return existing;
    const id = generateUuid();
    localStorage.setItem(VISITOR_STORAGE_KEY, id);
    return id;
  } catch {
    return generateUuid();
  }
}

export function getTrackingSessionId() {
  try {
    const existing = sessionStorage.getItem(TRACKING_SESSION_KEY);
    return existing && UUID_REGEX.test(existing) ? existing : null;
  } catch {
    return null;
  }
}

export function setTrackingSessionId(sessionId) {
  try {
    if (sessionId && UUID_REGEX.test(sessionId)) {
      sessionStorage.setItem(TRACKING_SESSION_KEY, sessionId);
    } else {
      sessionStorage.removeItem(TRACKING_SESSION_KEY);
    }
  } catch {
    // storage blocked
  }
}

export function getAuthSession() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.access_token) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function setAuthSession(sessionData) {
  try {
    if (!sessionData || !sessionData.access_token) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } else {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(sessionData));
    }
  } catch {
    // storage blocked
  }
  window.dispatchEvent(
    new CustomEvent('vocalsign:auth-changed', {
      detail: { user: sessionData?.user || null }
    })
  );
}

export function clearAuthSession() {
  setAuthSession(null);
}

export function getCurrentUser() {
  return getAuthSession()?.user || null;
}

export function syncTrackingFromResponse(tracking) {
  if (tracking && typeof tracking === 'object' && tracking.session_id) {
    setTrackingSessionId(tracking.session_id);
  }
}

let refreshInFlight = null;

export async function refreshAuthToken() {
  const current = getAuthSession();
  if (!current?.refresh_token) return null;

  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    try {
      const res = await fetch('/api/auth/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: current.refresh_token })
      });
      if (!res.ok) {
        clearAuthSession();
        return null;
      }
      const data = await res.json();
      if (!data?.session?.access_token) {
        clearAuthSession();
        return null;
      }
      const updated = {
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token || current.refresh_token,
        expires_at: data.session.expires_at,
        user: data.user || current.user
      };
      setAuthSession(updated);
      return updated;
    } catch {
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

export async function apiFetch(path, options = {}, { retryOnAuthError = true } = {}) {
  const headers = new Headers(options.headers || {});
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;

  if (!isFormData && options.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const visitorId = getVisitorId();
  const trackingSessionId = getTrackingSessionId();
  if (visitorId) headers.set('x-visitor-id', visitorId);
  if (trackingSessionId) headers.set('x-session-id', trackingSessionId);

  const authSession = getAuthSession();
  if (authSession?.access_token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${authSession.access_token}`);
  }

  let res;
  try {
    res = await fetch(path, { ...options, headers });
  } catch {
    const err = new Error('Tidak dapat terhubung ke server backend. Pastikan server backend aktif.');
    err.isNetworkError = true;
    throw err;
  }

  if (res.status === 401 && retryOnAuthError && authSession?.refresh_token && path !== '/api/auth/refresh') {
    const refreshed = await refreshAuthToken();
    if (refreshed?.access_token) {
      headers.set('Authorization', `Bearer ${refreshed.access_token}`);
      res = await fetch(path, { ...options, headers });
    }
  }

  let payload = null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      payload = await res.json();
    } catch {
      payload = null;
    }
  }

  if (!res.ok) {
    const detailText = Array.isArray(payload?.details)
      ? payload.details.join(' ')
      : '';
    const msg = payload?.error
      ? detailText
        ? `${payload.error} ${detailText}`
        : payload.error
      : `Permintaan gagal (${res.status}).`;
    const err = new Error(msg);
    err.status = res.status;
    err.payload = payload;
    throw err;
  }

  return payload;
}

// --- Session Tracking Lifecycle (Guest & Registered) ---
let trackingStarted = false;
let heartbeatTimer = null;

export async function startTrackingSession() {
  try {
    const visitorId = getVisitorId();
    const existingSessionId = getTrackingSessionId();
    const body = { visitor_id: visitorId };
    if (existingSessionId) body.session_id = existingSessionId;

    const data = await apiFetch('/api/tracking/session/start', {
      method: 'POST',
      body: JSON.stringify(body)
    });
    syncTrackingFromResponse(data?.tracking);
    return data?.tracking || null;
  } catch {
    // Non-blocking: aplikasi tetap bisa dipakai walau backend/tracking belum aktif
    return null;
  }
}

export async function sendTrackingHeartbeat() {
  if (document.hidden) return;
  const visitorId = getVisitorId();
  const sessionId = getTrackingSessionId();
  if (!sessionId) {
    await startTrackingSession();
    return;
  }
  try {
    const data = await apiFetch('/api/tracking/session/heartbeat', {
      method: 'POST',
      body: JSON.stringify({ visitor_id: visitorId, session_id: sessionId })
    });
    if (data?.tracking?.session_status === 'Expired') {
      setTrackingSessionId(null);
      await startTrackingSession();
    }
  } catch {
    // Non-blocking
  }
}

export function sendTrackingEndBeacon(reason = 'page_unload') {
  const visitorId = getVisitorId();
  const sessionId = getTrackingSessionId();
  if (!visitorId || !sessionId) return;

  const body = JSON.stringify({
    visitor_id: visitorId,
    session_id: sessionId,
    reason
  });

  if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
    const blob = new Blob([body], { type: 'text/plain;charset=UTF-8' });
    navigator.sendBeacon('/api/tracking/session/end', blob);
  }
}

export function initTracking() {
  if (trackingStarted) return;
  trackingStarted = true;

  startTrackingSession();

  heartbeatTimer = window.setInterval(() => {
    sendTrackingHeartbeat();
  }, 60 * 1000);

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) sendTrackingHeartbeat();
  });

  window.addEventListener('pagehide', () => {
    sendTrackingEndBeacon('page_unload');
  });
}

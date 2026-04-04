/**
 * VisionMark API Client
 * All calls proxy through Vite → FastAPI at localhost:8000
 */

const BASE = '/api';

async function request(url, options = {}) {
  const res = await fetch(`${BASE}${url}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || 'Request failed');
  }
  return res.json();
}

// ── Health ──────────────────────────────────────────────────
export const getHealth = () => request('/health');

// ── Subjects ────────────────────────────────────────────────
export const getSubjects = () => request('/subjects');

// ── Auth ────────────────────────────────────────────────────
export const teacherLogin = (subject, password) =>
  request('/login', {
    method: 'POST',
    body: JSON.stringify({ subject, password }),
  });

export const adminLogin = (password) =>
  request('/admin/login', {
    method: 'POST',
    body: JSON.stringify({ password }),
  });

// ── Admin ───────────────────────────────────────────────────
export const getAdminSubjects = () => request('/admin/subjects');

export const addSubject = (name, password) =>
  request('/admin/subjects', {
    method: 'POST',
    body: JSON.stringify({ name, password }),
  });

export const deleteSubject = (name) =>
  request('/admin/subjects', {
    method: 'DELETE',
    body: JSON.stringify({ name }),
  });

export const triggerDriveSync = () =>
  request('/admin/sync-drive', { method: 'POST' });

// ── Camera ──────────────────────────────────────────────────
export const startCamera = () =>
  request('/camera/start', { method: 'POST' });

export const stopCamera = () =>
  request('/camera/stop', { method: 'POST' });

export const getCameraStatus = () => request('/camera/status');

/** Returns the MJPEG stream URL for an <img> src */
export const getCameraFeedURL = () => `${BASE}/camera/feed`;

// ── Attendance ──────────────────────────────────────────────
export const saveAttendance = (subject) =>
  request(`/attendance/save?subject=${encodeURIComponent(subject)}`, {
    method: 'POST',
  });

export const getAttendanceStats = (subject) =>
  request(`/attendance/stats?subject=${encodeURIComponent(subject)}`);

export const clearAttendance = (subject) =>
  request(`/attendance/clear?subject=${encodeURIComponent(subject)}`, {
    method: 'POST',
  });

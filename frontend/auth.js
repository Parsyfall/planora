function resolveApiBase() {
  const { protocol, hostname, port, origin } = window.location;

  const isLocalHost = hostname === 'localhost' || hostname === '127.0.0.1';
  const isLocalFrontend = isLocalHost && (port === '8088' || port === '80' || port === '' || port === '5500' || port === '5501');

  if (isLocalFrontend || (isLocalHost && protocol.startsWith('http'))) {
    return 'http://localhost:3001/api';
  }

  return `${origin}/api`;
}

const API = resolveApiBase();
const TOKEN_KEY = 'planora_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export async function fetchJson(url, options = {}) {
  const token = getToken();
  const headers = new Headers(options.headers || {});

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(url, { ...options, headers });
  const isJson = response.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    const message = data?.message || `Request failed with status ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export async function requireAuth() {
  const token = getToken();
  if (!token) {
    window.location.href = '/';
    return null;
  }

  try {
    return await fetchJson(`${API}/users/me`);
  } catch {
    clearToken();
    window.location.href = '/';
    return null;
  }
}

export function redirectIfAuthenticated() {
  const token = getToken();
  if (token) {
    window.location.href = '/dashboard.html';
  }
}

export { API };

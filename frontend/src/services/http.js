// Thin HTTP client used by the service layer when talking to the real
// Laravel API. The mock backend (services/mockBackend.js) is used instead
// when config.useMock is true, so the rest of the app never needs to know
// which data source is active.

import { config } from '../config.js';

export class ApiError extends Error {
  constructor(message, status, errors = null) {
    super(message || 'Request failed');
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

function readToken() {
  try {
    const raw = localStorage.getItem(config.tokenStorageKey);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function clearSession() {
  try {
    localStorage.removeItem(config.tokenStorageKey);
    localStorage.removeItem('sbs_user');
  } catch {
    /* ignore storage failures */
  }
}

// Emit a single global signal when the session is no longer valid so the
// app can navigate to /login exactly once (avoiding redirect loops).
function signalUnauthorized() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('auth:unauthorized'));
  }
}

function buildUrl(path, params) {
  const base = `${config.apiBaseUrl}/${String(path).replace(/^\/+/, '')}`;
  if (!params) return base;
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    search.append(key, String(value));
  });
  const qs = search.toString();
  return qs ? `${base}?${qs}` : base;
}

async function parseBody(response) {
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return response.json();
  }
  return null;
}

/**
 * Laravel responses are wrapped as { success, message, data } where `data`
 * may be a paginator ({ data: [...], meta, links }) for collections, a
 * resource object ({ data: {...} }) for single items, or a raw payload
 * (e.g. { user, token } for login). This unwraps to the inner content.
 */
function unwrap(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return body;
  const envelope = 'data' in body ? body.data : body;
  // Unwrap a nested Laravel paginator ({ data: [...], meta, links }) to its
  // items. A plain resource/data object (e.g. { labels, data } for the sales
  // overview, or a single resource { ... }) must be returned as-is.
  if (
    envelope &&
    typeof envelope === 'object' &&
    !Array.isArray(envelope) &&
    'data' in envelope &&
    ('meta' in envelope || 'links' in envelope)
  ) {
    return envelope.data;
  }
  return envelope;
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, params, headers = {} } = options;
  const token = readToken();

  const requestHeaders = {
    Accept: 'application/json',
    ...headers,
  };
  if (token) requestHeaders.Authorization = `Bearer ${token}`;
  if (body !== undefined && !(body instanceof FormData)) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  const url = buildUrl(path, params);

  let response;
  try {
    response = await fetch(url, {
      method,
      headers: requestHeaders,
      body: body instanceof FormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    throw new ApiError('Network error — could not reach the server.', 0);
  }

  const data = await parseBody(response);

  if (!response.ok) {
    // 401: credentials/token are invalid or expired. Clear any persisted
    // session and signal the app to redirect to /login. We do NOT auto-logout
    // on 403 because that is an authorization (not authentication) failure.
    // The logout call itself hits an auth endpoint: if it returns 401 (e.g.
    // the token was already cleared), treat it as already logged out instead
    // of re-signalling, which would otherwise cause an infinite redirect loop.
    const isLogout = String(path || '').includes('auth/logout');
    if (response.status === 401 && !isLogout) {
      clearSession();
      signalUnauthorized();
    }

    const message =
      (data && (data.message || (data.errors && Object.values(data.errors).join(' ')))) ||
      `Request failed with status ${response.status}`;
    const errors = data && data.errors ? data.errors : null;
    throw new ApiError(message, response.status, errors);
  }

  if (response.status === 204) return null;
  return unwrap(data);
}

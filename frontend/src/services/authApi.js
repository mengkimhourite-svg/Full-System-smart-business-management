// Authentication service.
//   POST /v1/auth/login   -> { token, user }
//   POST /v1/auth/logout  -> 204
//   GET  /v1/auth/me      -> user
import { config } from '../config.js';
import { apiRequest } from './http.js';

function persistSession(token, user) {
  try {
    localStorage.setItem('sbs_token', JSON.stringify(token));
    localStorage.setItem('sbs_user', JSON.stringify(user));
  } catch {
    /* ignore storage failures */
  }
}

function clearSession() {
  try {
    localStorage.removeItem('sbs_token');
    localStorage.removeItem('sbs_user');
  } catch {
    /* ignore storage failures */
  }
}

export async function login({ email, password, remember = false }) {
  if (config.useMock) {
    await new Promise((r) => setTimeout(r, config.mockLatency));
    const user = {
      id: 1,
      name: email.split('@')[0] || 'Demo User',
      email,
      role: { slug: 'admin', name: 'Admin', permissions: [] },
    };
    const token = `mock-token-${Date.now()}`;
    persistSession(token, user);
    return { token, user };
  }
  const { token, user } = await apiRequest('/v1/auth/login', {
    method: 'POST',
    body: { email, password, remember },
  });
  persistSession(token, user);
  return { token, user };
}

export async function logout() {
  if (!config.useMock) {
    try {
      await apiRequest('/v1/auth/logout', { method: 'POST' });
    } catch {
      /* ignore logout errors — session is cleared regardless */
    }
  }
  clearSession();
}

export async function register(payload) {
  if (config.useMock) {
    await new Promise((r) => setTimeout(r, config.mockLatency));
    const user = {
      id: Date.now(),
      name: payload.name,
      email: payload.email,
      role: { slug: 'staff', name: 'Staff', permissions: [] },
    };
    return { user };
  }
  // Backend returns { user, token } or { user } depending on verification flow.
  const data = await apiRequest('/v1/auth/register', {
    method: 'POST',
    body: payload,
  });
  return data;
}

export async function checkEmail(email) {
  if (config.useMock) {
    await new Promise((r) => setTimeout(r, config.mockLatency));
    return { message: 'Email verified. You can now reset your password.' };
  }
  return apiRequest('/v1/auth/forgot-password', {
    method: 'POST',
    body: { email },
  });
}

export async function resetPassword({ email, password, password_confirmation }) {
  if (config.useMock) {
    await new Promise((r) => setTimeout(r, config.mockLatency));
    return { message: 'Password reset successfully.' };
  }
  return apiRequest('/v1/auth/reset-password', {
    method: 'POST',
    body: { email, password, password_confirmation },
  });
}

export async function me() {
  if (config.useMock) {
    try {
      const raw = localStorage.getItem('sbs_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }
  // The endpoint returns { success, data: { user: {...} } }; unwrap to the user object.
  const payload = await apiRequest('/v1/auth/me');
  return payload?.data?.user ?? payload?.user ?? payload;
}

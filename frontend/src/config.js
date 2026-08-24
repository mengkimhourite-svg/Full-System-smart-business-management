// Global frontend configuration sourced from environment variables.
// These values are injected at build time via Vite (import.meta.env).

const env = import.meta.env || {};

export const config = {
  // When true the app talks to the in-browser mock backend. When false it
  // talks to the real Laravel API. Flip this in .env for Phase 16.9.
  useMock: (env.VITE_USE_MOCK ?? 'true') !== 'false',

  // Base URL of the Laravel API (no trailing slash).
  apiBaseUrl: (env.VITE_API_BASE_URL || 'http://localhost:8000/api').replace(/\/+$/, ''),

  // Simulated network latency (ms) for the mock backend.
  mockLatency: Number(env.VITE_MOCK_LATENCY ?? 300),

  // Auth token storage key (kept in sync with AuthContext).
  tokenStorageKey: 'sbs_token',
};

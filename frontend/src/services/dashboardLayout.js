// Dashboard widget layout persistence.
//
// There is currently no backend endpoint for dashboard layout, so this is
// backed by localStorage. The API is intentionally async and isolated so a
// future endpoint (e.g. PATCH /v1/dashboard/layout) can be swapped in without
// touching any UI code — only the two functions below would change.

const STORAGE_KEY = 'sbs_dashboard_layout_v1';

export async function loadDashboardLayout(defaults) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return defaults;

    const out = {};
    for (const key of Object.keys(defaults)) {
      const def = defaults[key];
      const val = parsed[key];
      const valid =
        Array.isArray(val) &&
        val.length === def.length &&
        val.every((id) => def.includes(id));
      out[key] = valid ? val : def;
    }
    return out;
  } catch {
    return defaults;
  }
}

export async function saveDashboardLayout(layout) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(layout));
  } catch {
    /* ignore quota / privacy-mode errors */
  }
}

// Future backend hook (intentionally unused for now):
// export const saveDashboardLayout = (layout) =>
//   config.useMock
//     ? persistLocal(layout)
//     : apiRequest('/v1/dashboard/layout', { method: 'PATCH', body: layout });

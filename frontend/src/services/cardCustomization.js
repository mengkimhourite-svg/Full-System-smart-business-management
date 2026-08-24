// Per-card appearance customization persistence.
//
// There is no backend endpoint for card appearance, so this is backed by
// localStorage (same pattern as dashboardLayout.js). The API is synchronous and
// isolated so a future endpoint can be swapped in without touching UI code.
//
// Stored shape (only non-default entries are persisted, keeping storage small
// and resilient to new card ids / new font roles):
//
//   {
//     "kpi-sales": {
//       "cardColor": "#1565C0" | null,
//       "font": { "title": "auto" | "#RRGGBB", "value": ..., "secondary": ..., "trend": ... }
//     }
//   }

const STORAGE_KEY = 'sbs_card_customization_v1';

export const DEFAULT_FONT = {
  title: 'auto',
  value: 'auto',
  secondary: 'auto',
  trend: 'auto',
};

export function defaultCardState() {
  return { cardColor: null, font: { ...DEFAULT_FONT } };
}

function sanitizeFont(font) {
  const out = { ...DEFAULT_FONT };
  if (font && typeof font === 'object') {
    for (const key of Object.keys(DEFAULT_FONT)) {
      const v = font[key];
      if (v === 'auto' || (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v))) {
        out[key] = v;
      }
    }
  }
  return out;
}

function sanitizeCard(raw) {
  if (!raw || typeof raw !== 'object') return null;
  return {
    cardColor:
      typeof raw.cardColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.cardColor)
        ? raw.cardColor.toLowerCase()
        : null,
    font: sanitizeFont(raw.font),
  };
}

export function loadCardCustomization() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const out = {};
    for (const [id, val] of Object.entries(parsed)) {
      const clean = sanitizeCard(val);
      // Only keep entries that actually differ from the default.
      if (clean && (clean.cardColor || JSON.stringify(clean.font) !== JSON.stringify(DEFAULT_FONT))) {
        out[id] = clean;
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function saveCardCustomization(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    /* ignore quota / privacy-mode errors */
  }
}

export function clearCardCustomization() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

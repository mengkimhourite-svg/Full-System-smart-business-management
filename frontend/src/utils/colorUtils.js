// Color math + accessibility helpers for the Card Color & Font customization
// feature. Pure functions, no React, easily unit-testable.
//
// All functions are defensive: invalid input falls back to safe defaults so a
// bad value in localStorage can never crash the UI.

/* -------------------------------------------------------------------------- */
/* Hex / RGB / HSV conversions                                                 */
/* -------------------------------------------------------------------------- */

function normalizeHex(hex) {
  if (typeof hex !== 'string') return null;
  let h = hex.trim().replace(/^#/, '');
  if (h.length === 3) {
    h = h
      .split('')
      .map((c) => c + c)
      .join('');
  }
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
  return `#${h.toLowerCase()}`;
}

export function hexToRgb(hex) {
  const h = normalizeHex(hex);
  if (!h) return null;
  const int = parseInt(h.slice(1), 16);
  return { r: (int >> 16) & 255, g: (int >> 8) & 255, b: int & 255 };
}

export function rgbToHex(r, g, b) {
  const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
  const toHex = (n) => clamp(n).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function hexToHsv(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return { h: 0, s: 0, v: 0 };
  const { r, g, b } = rgb;
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;

  let h = 0;
  if (delta !== 0) {
    if (max === rn) h = ((gn - bn) / delta) % 6;
    else if (max === gn) h = (bn - rn) / delta + 2;
    else h = (rn - gn) / delta + 4;
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }

  const s = max === 0 ? 0 : delta / max;
  const v = max;
  return { h, s, v };
}

export function hsvToHex(h, s, v) {
  const ch = ((h % 360) + 360) % 360;
  const cs = Math.max(0, Math.min(1, s));
  const cv = Math.max(0, Math.min(1, v));

  const c = cv * cs;
  const x = c * (1 - Math.abs(((ch / 60) % 2) - 1));
  const m = cv - c;

  let r = 0;
  let g = 0;
  let b = 0;
  if (ch < 60) [r, g, b] = [c, x, 0];
  else if (ch < 120) [r, g, b] = [x, c, 0];
  else if (ch < 180) [r, g, b] = [0, c, x];
  else if (ch < 240) [r, g, b] = [0, x, c];
  else if (ch < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

export function isValidHex(hex) {
  return normalizeHex(hex) !== null;
}

/* -------------------------------------------------------------------------- */
/* Contrast & readability                                                      */
/* -------------------------------------------------------------------------- */

function relativeLuminance({ r, g, b }) {
  const channel = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

// WCAG contrast ratio between two hex colors (1..21).
export function contrastRatio(hex1, hex2) {
  const a = hexToRgb(hex1);
  const b = hexToRgb(hex2);
  if (!a || !b) return 1;
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

// Returns either '#0F1B2D' or '#FFFFFF' — whichever is more readable on `bg`.
export function readableOn(bgHex) {
  const bg = hexToRgb(bgHex);
  if (!bg) return '#0F1B2D';
  return contrastRatio(bgHex, '#FFFFFF') >= contrastRatio(bgHex, '#0F1B2D')
    ? '#FFFFFF'
    : '#0F1B2D';
}

// Icon foreground derived from the chosen accent so it stays legible on its
// own soft tint. Light accents are darkened; dark accents are kept as-is.
export function readableAccent(accentHex) {
  const rgb = hexToRgb(accentHex);
  if (!rgb) return accentHex;
  const lum = relativeLuminance(rgb);
  if (lum > 0.55) {
    // Too light for a light tint — pull toward the dark text color.
    const dark = hexToRgb('#0F1B2D');
    const mix = (c, d, t) => c * (1 - t) + d * t;
    return rgbToHex(
      mix(rgb.r, dark.r, 0.55),
      mix(rgb.g, dark.g, 0.55),
      mix(rgb.b, dark.b, 0.55)
    );
  }
  return accentHex;
}

// Returns a translucent rgba() string of `hex` at `alpha` (0..1).
export function rgbaString(hex, alpha) {
  const rgb = hexToRgb(hex);
  if (!rgb) return 'transparent';
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
}

// Returns a CSS color-mix() expression that tints `surfaceVar` with `hex`.
// Used so the subtle card tint adapts to Light/Dark mode automatically.
export function colorTint(hex, surfaceVar = 'var(--color-surface)', percent = 6) {
  return `color-mix(in srgb, ${hex} ${percent}%, ${surfaceVar})`;
}

// True when a custom text color is uncomfortably low-contrast on the active
// surface, so the UI can recommend switching back to Auto.
export function isLowContrast(textHex, surfaceHex, large = false) {
  const ratio = contrastRatio(textHex, surfaceHex);
  return ratio < (large ? 3 : 4.5);
}

export { normalizeHex };

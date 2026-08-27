import i18n from '../i18n/index.js';

// Resolve the Intl locale for the active UI language. Khmer uses the
// Khmer (Cambodia) locale; everything else falls back to US English.
function activeLocale() {
  const lng = i18n.language;
  if (lng === 'km') return 'km-KH';
  return 'en-US';
}

export function formatCurrency(value, currency = 'USD') {
  const n = Number(value) || 0;
  return new Intl.NumberFormat(activeLocale(), {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(n);
}

export function formatNumber(value) {
  return new Intl.NumberFormat(activeLocale()).format(Number(value) || 0);
}

export function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return new Intl.DateTimeFormat(activeLocale(), {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(d);
}

export function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return new Intl.DateTimeFormat(activeLocale(), {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

const STATUS_MAP = {
  paid: 'success',
  completed: 'success',
  'in stock': 'success',
  active: 'success',
  delivered: 'success',
  pending: 'warning',
  'low stock': 'warning',
  processing: 'info',
  partial: 'info',
  new: 'info',
  overdue: 'danger',
  cancelled: 'danger',
  'out of stock': 'danger',
  inactive: 'neutral',
  refunded: 'neutral',
};

export function statusVariant(status) {
  if (!status) return 'neutral';
  return STATUS_MAP[String(status).toLowerCase()] || 'neutral';
}

// ── Cambodia Phone Formatting ────────────────────────────────────────────────
// Stores as: +85512345678
// Displays as: +855 12 345 678

/**
 * Normalize a phone input to storage format: +855XXXXXXXXX (no spaces).
 * Strips all non-digit chars, prepends +855 if missing.
 * Returns '' for empty/invalid input.
 */
export function normalizePhone(value) {
  if (!value) return '';
  let digits = String(value).replace(/\D/g, '');
  // Strip leading 0 if present (012345678 → 12345678)
  if (digits.startsWith('0')) digits = digits.slice(1);
  // Strip country code if user typed 855 prefix
  if (digits.startsWith('855')) digits = digits.slice(3);
  // Must be 8-9 digits for Cambodia
  if (digits.length < 8 || digits.length > 9) return '';
  return `+855${digits}`;
}

/**
 * Format a normalized phone (+85512345678) for display: +855 12 345 678.
 * Returns '—' for empty input.
 */
export function formatPhone(value) {
  if (!value) return '—';
  const digits = String(value).replace(/\D/g, '');
  if (digits.length < 8) return value;
  // Ensure +855 prefix
  const d = digits.startsWith('855') ? digits : `855${digits}`;
  const local = d.slice(3);
  if (local.length === 8) {
    return `+855 ${local.slice(0, 2)} ${local.slice(2, 5)} ${local.slice(5)}`;
  }
  if (local.length === 9) {
    return `+855 ${local.slice(0, 2)} ${local.slice(2, 5)} ${local.slice(5)}`;
  }
  return `+855${local}`;
}

/**
 * Handle phone input change: auto-prepend +855 and allow only digits after it.
 * Call this in onChange handlers for phone inputs.
 */
export function handlePhoneInput(e) {
  let val = e.target.value;
  // Remove everything except digits and +
  val = val.replace(/[^\d+]/g, '');
  // If empty or just '+', show '+855'
  if (!val || val === '+') {
    return '+855';
  }
  // Ensure it starts with +
  if (!val.startsWith('+')) {
    val = '+' + val;
  }
  // Strip + from digit count
  const digits = val.replace(/\D/g, '');
  // If user typed 0, strip it
  const local = digits.startsWith('0') ? digits.slice(1) : digits;
  // If user typed 855 prefix, strip it
  const finalDigits = local.startsWith('855') ? local.slice(3) : local;
  // Limit to 9 digits
  return '+855' + finalDigits.slice(0, 9);
}

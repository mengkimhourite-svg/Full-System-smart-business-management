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

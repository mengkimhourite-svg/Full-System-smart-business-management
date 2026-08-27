/* Lightweight, dependency-free validation helpers.
   Each returns an error string ('' when valid) so they can be composed. */

export function validateRequired(value, label = 'This field') {
  if (value === undefined || value === null || String(value).trim() === '') {
    return `${label} is required.`;
  }
  return '';
}

export function validateNumber(value, { min, label } = {}) {
  if (value === '' || value === null || value === undefined) return '';
  const n = Number(value);
  if (Number.isNaN(n)) return `${label || 'Value'} must be a valid number.`;
  if (min !== undefined && n < min) {
    return `${label || 'Value'} must be greater than or equal to ${min}.`;
  }
  return '';
}

export function validateEmail(value) {
  if (!value) return '';
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(value) ? '' : 'Enter a valid email address.';
}

export function validatePhone(value) {
  if (!value) return '';
  // Strip all non-digits for validation
  const digits = String(value).replace(/\D/g, '');
  // Accept: 8-9 digits (local), or 11-12 digits (with 855 prefix), or 13-14 digits (with +855 prefix)
  if (digits.length >= 8 && digits.length <= 14) return '';
  return 'Enter a valid Cambodia phone number (e.g., 012345678 or +85512345678).';
}

export function validateMinLength(value, min, label = 'This field') {
  if (!value) return '';
  if (value.length < min) {
    return `${label} must be at least ${min} characters.`;
  }
  return '';
}

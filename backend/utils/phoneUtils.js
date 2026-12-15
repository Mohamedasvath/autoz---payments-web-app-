/**
 * Normalizes an Indian mobile number by stripping spaces, dashes, +91, or leading 0.
 */
export function normalizePhone(raw) {
  if (!raw) return '';
  let digits = String(raw).replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return digits;
}

/**
 * Validates standard 10-digit Indian mobile number format (starts with 6-9).
 */
export function isValidPhone(raw) {
  const digits = normalizePhone(raw);
  return /^[6-9]\d{9}$/.test(digits);
}

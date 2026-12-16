/**
 * Normalizes Horizon integer strings or safe non-negative integer numbers.
 * Returns null for malformed, negative, fractional, or unsafe numeric values.
 * @param {unknown} value
 * @returns {string | null}
 */
export function normalizeHorizonInt(value) {
  if (typeof value === 'string' && /^\d+$/.test(value)) {
    return value;
  }
  if (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0) {
    // Some Horizon-compatible gateways serialize integer fields as JSON numbers.
    // Accept only safe integers so conversion to BigInt cannot inherit float rounding.
    return String(value);
  }
  return null;
}

/** @param {string | number} value @returns {string} */
export function stroopsToPi(value) {
  const normalized = normalizeHorizonInt(value);
  if (normalized === null) {
    throw new TypeError('Stroops must be a non-negative integer string or safe integer number');
  }

  const amount = BigInt(normalized);
  const whole = amount / 10_000_000n;
  const fraction = (amount % 10_000_000n).toString().padStart(7, '0').replace(/0+$/, '');
  return fraction ? whole.toString() + '.' + fraction : whole.toString();
}

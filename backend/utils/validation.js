import mongoose from 'mongoose';

export const EMAIL_REGEX = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
export const MEDIA_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;
export const DIGITS_ONLY_REGEX = /^\d+$/;

export function isValidEmail(email) {
  return typeof email === 'string' && !/[\r\n]/.test(email) && EMAIL_REGEX.test(email.trim());
}

export function hasCRLF(value) {
  return typeof value !== 'string' || /[\r\n]/.test(value);
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function parseBoolFlag(value) {
  if (typeof value === 'boolean') return value;
  if (value === 'true') return true;
  if (value === 'false' || value === undefined || value === null) return false;
  return null;
}

export function parsePositiveInt(value) {
  if (value === undefined || value === null || value === '') return null;
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
}

export function parseNonNegativeNumber(value) {
  if (value === undefined || value === null || value === '') return null;
  const num = Number(value);
  return typeof num === 'number' && Number.isFinite(num) && num >= 0 ? num : null;
}

export function isValidMediaId(value) {
  return typeof value === 'string' && MEDIA_ID_REGEX.test(value.trim());
}

export function isValidNumericId(value) {
  return (typeof value === 'string' || typeof value === 'number') && DIGITS_ONLY_REGEX.test(String(value).trim());
}

export function isValidObjectId(id) {
  return typeof id === 'string' && mongoose.Types.ObjectId.isValid(id);
}

export function isSafeHttpUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

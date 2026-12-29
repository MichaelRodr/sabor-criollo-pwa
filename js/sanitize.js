/**
 * Sabor Criollo — Shared XSS sanitization helpers
 */

const SAFE_DATA_IMAGE_RE = /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i;
const SAFE_RELATIVE_RE = /^(?:\.\/)?assets\/[A-Za-z0-9._\-/]+$/;

/**
 * Escapes HTML special characters for safe interpolation inside template literals.
 */
export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Allows only safe image URLs:
 * - Local bundled paths under assets/ (no path traversal)
 * - HTTPS URLs
 * - Raster base64 Data URLs (blocks SVG/HTML data URIs that can carry scripts)
 */
export function sanitizeImageUrl(url, fallback = './assets/images/hero-spread.jpg') {
  const raw = String(url ?? '').trim();
  if (!raw) return fallback;

  if (raw.includes('..') || /[\u0000-\u001f\u007f]/.test(raw)) {
    return fallback;
  }

  if (SAFE_RELATIVE_RE.test(raw)) {
    return raw.startsWith('./') ? raw : `./${raw}`;
  }

  if (SAFE_DATA_IMAGE_RE.test(raw)) {
    return raw;
  }

  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:') {
      return parsed.href;
    }
  } catch {
    return fallback;
  }

  return fallback;
}

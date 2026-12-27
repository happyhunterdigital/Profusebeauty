// Shared Cloudinary delivery helpers.
// Every product and campaign photo in the storefront is served from Cloudinary.
// These helpers inject `f_auto,q_auto` plus a capped width (`c_limit` never
// upscales) so originals (often 1.5-2 MB PNGs) are converted to AVIF/WebP at the
// size the layout actually renders. Works for hardcoded URLs and for URLs that
// come from Firestore (CMS products, combo offers, pages).

const CLOUDINARY_IMAGE_UPLOAD = /^(https?:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/;

/**
 * Inject delivery transforms into a Cloudinary image URL. Existing transform
 * segments before the version (v123...) are replaced by `transform`; `f_auto`
 * and `q_auto` are always present. Non-Cloudinary URLs are returned untouched.
 */
export function cld(url: string | null | undefined, transform = 'f_auto,q_auto'): string {
  if (!url) return '';
  const match = url.match(CLOUDINARY_IMAGE_UPLOAD);
  if (!match) return url;

  const [, prefix, rest] = match;
  const parts = rest.split('/');
  const versionIndex = parts.findIndex((part) => /^v\d+$/.test(part));
  const tail = versionIndex >= 0 ? parts.slice(versionIndex).join('/') : rest;

  const tokens = transform
    .split(',')
    .map((token) => token.trim())
    .filter(Boolean);

  const has = (key: string) => tokens.some((token) => token === key || token.startsWith(`${key}_`));
  if (!has('f_auto')) tokens.unshift('f_auto');
  if (!has('q_auto')) tokens.splice(tokens.includes('f_auto') ? 1 : 0, 0, 'q_auto');

  return `${prefix}${tokens.join(',')}/${tail}`;
}

/** Cloudinary URL at a capped pixel width with automatic format + quality. */
export function cldWidth(url: string | null | undefined, width: number, extra = ''): string {
  return cld(url, `f_auto,q_auto,w_${width},c_limit${extra ? `,${extra}` : ''}`);
}

/** Responsive srcset string for a Cloudinary image. */
export function cldSrcSet(
  url: string | null | undefined,
  widths: number[],
  extra = '',
): string {
  if (!url) return '';
  return widths
    .map((width) => `${cldWidth(url, width, extra)} ${width}w`)
    .join(', ');
}

import { loadEnv } from 'vite';

export function getSiteUrl(mode) {
  const value = loadEnv(mode, process.cwd(), 'SITE_URL').SITE_URL?.trim();
  if (!value) return null;

  const url = URL.parse(value);
  if (!url || url.protocol !== 'https:' || url.username || url.password || /[?#]/.test(value)) {
    throw new Error('SITE_URL must be a public HTTPS URL without credentials, a query, or a fragment.');
  }
  if (!url.pathname.endsWith('/')) url.pathname += '/';
  return url;
}

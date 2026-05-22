/**
 * Resolve the public base URL of the app across environments.
 *
 * Priority:
 *   1. NEXT_PUBLIC_APP_URL (explicit, set in Vercel env)
 *   2. VERCEL_URL (auto-injected by Vercel on every deploy/preview)
 *   3. http://localhost:3000 (local dev fallback)
 */
export function getBaseUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_APP_URL;
  if (explicit && !explicit.startsWith('http://localhost')) return explicit;

  const vercel = process.env.VERCEL_URL;
  if (vercel) return `https://${vercel}`;

  return explicit || 'http://localhost:3000';
}

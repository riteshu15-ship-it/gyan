import { env } from './env.js';

/**
 * Origins allowed to call the API and open game sockets: the web app, the Capacitor Android/iOS
 * webviews and local development. Shared by Express CORS and Socket.IO so they can never disagree.
 */
export function getAllowedOrigins(): string[] {
  const origins = env.CORS_ORIGIN.split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  // The deployed web app is always allowed, even if CORS_ORIGIN was not updated to include it
  const frontendOrigin = new URL(env.FRONTEND_URL).origin;
  if (!origins.includes(frontendOrigin)) origins.push(frontendOrigin);
  return origins;
}

/**
 * Requests without an Origin header (mobile HTTP clients, curl, server-to-server) are allowed:
 * CORS only protects browsers. A "*" entry is honoured outside production only; env validation
 * rejects it in production because it cannot be combined safely with cookies.
 */
export function isOriginAllowed(origin: string | undefined, allowed: string[] = getAllowedOrigins()): boolean {
  if (!origin) return true;
  if (allowed.includes(origin)) return true;
  return env.NODE_ENV !== 'production' && allowed.includes('*');
}

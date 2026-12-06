import { logger } from './logger.js';

/**
 * Error monitoring hook, Sentry-ready and OFF unless SENTRY_DSN is set.
 *
 * Nothing is installed by default. To switch it on:
 *   1. npm install @sentry/node
 *   2. set SENTRY_DSN in the environment
 * Without the package or without a DSN, every function here is a safe no-op.
 */
interface SentryLike {
  init(options: { dsn: string; environment: string; tracesSampleRate: number }): void;
  captureException(error: unknown, context?: { extra?: Record<string, unknown> }): void;
}

let sentry: SentryLike | null = null;

function isSentryLike(value: unknown): value is SentryLike {
  const candidate = value as Partial<SentryLike> | null;
  return typeof candidate?.init === 'function' && typeof candidate?.captureException === 'function';
}

export async function initErrorReporting(dsn: string | undefined, environment: string): Promise<boolean> {
  if (!dsn) return false;
  try {
    // The module name is held in a variable so the build does not require the package
    const moduleName = '@sentry/node';
    const loaded: unknown = await import(moduleName);
    if (!isSentryLike(loaded)) throw new Error('@sentry/node did not expose init and captureException');
    loaded.init({ dsn, environment, tracesSampleRate: 0 });
    sentry = loaded;
    logger.info('Error monitoring enabled');
    return true;
  } catch (err) {
    logger.warn({ err }, 'SENTRY_DSN is set but @sentry/node could not be loaded; run "npm install @sentry/node"');
    return false;
  }
}

/** Report an unexpected error. Safe to call anywhere; does nothing when monitoring is off. */
export function reportError(error: unknown, extra?: Record<string, unknown>): void {
  if (!sentry) return;
  try {
    sentry.captureException(error, { extra });
  } catch (err) {
    logger.warn({ err }, 'Failed to send error to monitoring');
  }
}

/** Test helper: forget any configured reporter. */
export function resetErrorReporting(): void {
  sentry = null;
}

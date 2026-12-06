import { describe, it, expect, afterEach } from 'vitest';
import { initErrorReporting, reportError, resetErrorReporting } from '../src/utils/errorReporter.js';

afterEach(() => resetErrorReporting());

describe('Error monitoring hook', () => {
  it('stays off without a DSN', async () => {
    expect(await initErrorReporting(undefined, 'test')).toBe(false);
    expect(await initErrorReporting('', 'test')).toBe(false);
  });

  it('does not crash when a DSN is set but the SDK is not installed', async () => {
    expect(await initErrorReporting('https://key@example.ingest.sentry.io/1', 'test')).toBe(false);
  });

  it('reportError is a safe no-op while monitoring is off', () => {
    expect(() => reportError(new Error('boom'), { path: '/x' })).not.toThrow();
  });
});

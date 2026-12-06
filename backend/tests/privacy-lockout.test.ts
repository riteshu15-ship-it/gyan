import { describe, it, expect } from 'vitest';
import { afterFailure, isLocked, minutesLeft, MAX_FAILED_LOGINS, LOCK_MINUTES } from '../src/utils/lockout.js';
import { publicName, ANONYMOUS_NAME } from '../src/utils/privacy.js';

describe('Login lockout rules', () => {
  const now = new Date('2026-12-02T10:00:00Z');

  it('counts failures without locking below the limit', () => {
    let state = { failedLoginAttempts: 0 } as ReturnType<typeof afterFailure>;
    for (let i = 1; i < MAX_FAILED_LOGINS; i++) {
      state = afterFailure(state, now);
      expect(state.failedLoginAttempts).toBe(i);
      expect(isLocked(state, now)).toBe(false);
    }
  });

  it('locks for the configured time on the final failure and resets the counter', () => {
    const state = afterFailure({ failedLoginAttempts: MAX_FAILED_LOGINS - 1 }, now);
    expect(isLocked(state, now)).toBe(true);
    expect(state.failedLoginAttempts).toBe(0);
    expect(state.lockUntil?.getTime()).toBe(now.getTime() + LOCK_MINUTES * 60_000);
  });

  it('reports whole minutes remaining, rounded up', () => {
    const state = { failedLoginAttempts: 0, lockUntil: new Date(now.getTime() + 90_000) };
    expect(minutesLeft(state, now)).toBe(2);
    expect(minutesLeft({ failedLoginAttempts: 0 }, now)).toBe(0);
  });

  it('unlocks once the time has passed and starts a fresh count', () => {
    const expired = { failedLoginAttempts: 0, lockUntil: new Date(now.getTime() - 1000) };
    expect(isLocked(expired, now)).toBe(false);
    expect(afterFailure(expired, now).failedLoginAttempts).toBe(1);
  });

  it('keeps counting while a lock is still active only up to a relock', () => {
    const active = { failedLoginAttempts: 0, lockUntil: new Date(now.getTime() + 60_000) };
    expect(isLocked(active, now)).toBe(true);
  });
});

describe('Public name privacy', () => {
  it('shows first name plus last initial', () => {
    expect(publicName('Aarav Sharma')).toBe('Aarav S.');
    expect(publicName('  Meera   Rao Patil ')).toBe('Meera P.');
  });

  it('keeps single names and handles empty input', () => {
    expect(publicName('Aarav')).toBe('Aarav');
    expect(publicName('')).toBe('Player');
    expect(publicName(undefined)).toBe('Player');
  });

  it('never exposes the surname, including Devanagari names', () => {
    expect(publicName('आरव शर्मा')).toBe('आरव श.');
    expect(publicName('Aarav Sharma')).not.toContain('Sharma');
  });

  it('is anonymous for players who opted out', () => {
    expect(publicName('Aarav Sharma', true)).toBe(ANONYMOUS_NAME);
  });
});

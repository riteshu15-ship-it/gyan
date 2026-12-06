/**
 * Per-account login lockout.
 *
 * The IP-based rate limiter stops one machine hammering the API, but an attacker spreading guesses
 * across many IPs (or a whole school behind one) needs a per-ACCOUNT limit as well.
 * After MAX_FAILED_LOGINS wrong passwords in a row the account refuses logins for LOCK_MINUTES.
 */
export const MAX_FAILED_LOGINS = 5;
export const LOCK_MINUTES = 15;

export interface LockoutState {
  failedLoginAttempts: number;
  lockUntil?: Date;
}

export function isLocked(state: LockoutState, now: Date = new Date()): boolean {
  return state.lockUntil !== undefined && state.lockUntil.getTime() > now.getTime();
}

/** Whole minutes left on a lock, rounded up (never less than 1 while locked). */
export function minutesLeft(state: LockoutState, now: Date = new Date()): number {
  if (!isLocked(state, now) || !state.lockUntil) return 0;
  return Math.max(1, Math.ceil((state.lockUntil.getTime() - now.getTime()) / 60_000));
}

/** State after one more wrong password. Locks (and restarts the count) on reaching the limit. */
export function afterFailure(state: LockoutState, now: Date = new Date()): LockoutState {
  // A lock that has already expired starts a fresh count
  const previous = state.lockUntil && !isLocked(state, now) ? 0 : state.failedLoginAttempts;
  const attempts = previous + 1;
  if (attempts >= MAX_FAILED_LOGINS) {
    return { failedLoginAttempts: 0, lockUntil: new Date(now.getTime() + LOCK_MINUTES * 60_000) };
  }
  return { failedLoginAttempts: attempts };
}

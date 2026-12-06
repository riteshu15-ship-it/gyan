import { env } from '../config/env.js';

/**
 * Immediate session revocation for access tokens.
 *
 * Access tokens are stateless JWTs, so by themselves they stay valid until they expire even after a
 * user is deactivated, deleted, demoted or has reset their password. When any of those happens we
 * record the moment here, and the auth middleware (HTTP and Socket.IO) rejects every token issued
 * before it.
 *
 * The record lives in memory, which matches how this server already runs (one instance, in-memory
 * rate limits and game timers). After a restart the map is empty, but refresh tokens are cleared in
 * the database at the same time, so a revoked user can only keep an old access token alive for its
 * remaining lifetime (15 minutes by default).
 */
const revokedAt = new Map<string, number>();

/** How long a revocation must be remembered: as long as the longest-lived access token. */
function retentionMs(): number {
  const raw = env.JWT_ACCESS_EXPIRES_IN.trim();
  const match = /^(\d+)\s*(ms|s|m|h|d)?$/i.exec(raw);
  const fallback = 24 * 60 * 60 * 1000;
  if (!match) return fallback;
  const value = Number(match[1]);
  const unit = (match[2] ?? 's').toLowerCase();
  const units: Record<string, number> = { ms: 1, s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };
  const factor = units[unit] ?? 1000;
  // Small safety margin on top of the token lifetime
  return Math.max(value * factor, 60_000) + 60_000;
}

function prune(now: number): void {
  const keep = retentionMs();
  for (const [userId, at] of revokedAt) {
    if (now - at > keep) revokedAt.delete(userId);
  }
}

/** Invalidate every access token that was issued for this user before now. */
export function revokeUserSessions(userId: string, now: number = Date.now()): void {
  revokedAt.set(userId, now);
  if (revokedAt.size > 500) prune(now);
}

/**
 * True when the token was issued before the user's sessions were revoked.
 * `iat` has one-second resolution, so a token minted in the same second as the revocation is
 * treated as new: otherwise a user who logs in right after a password reset would be rejected.
 */
export function isTokenRevoked(userId: string, issuedAtSeconds: number | undefined): boolean {
  const at = revokedAt.get(userId);
  if (at === undefined) return false;
  if (issuedAtSeconds === undefined) return true;
  return issuedAtSeconds < Math.floor(at / 1000);
}

/** Test helper. */
export function resetRevocations(): void {
  revokedAt.clear();
}

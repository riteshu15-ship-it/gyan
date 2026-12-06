/**
 * Privacy rules for anything shown publicly (leaderboards, rankings).
 *
 * Many players are minors, so public lists show a first name plus the initial of the last name
 * ("Aarav S."), and anyone can opt out entirely. Full names stay on the player's own screens and
 * on teacher/admin tools that genuinely need them.
 */
export const ANONYMOUS_NAME = 'Anonymous player';

/** "Aarav Sharma" becomes "Aarav S."; a single name stays as is; opted-out users are anonymous. */
export function publicName(fullName: string | undefined | null, hidden = false): string {
  if (hidden) return ANONYMOUS_NAME;
  const parts = (fullName ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Player';
  if (parts.length === 1) return parts[0];
  const lastInitial = Array.from(parts[parts.length - 1])[0]?.toUpperCase() ?? '';
  return `${parts[0]} ${lastInitial}.`;
}

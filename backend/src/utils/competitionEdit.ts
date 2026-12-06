import type { CompetitionStatus } from '../models/Competition.js';

/**
 * Which competition fields may still be changed, by status.
 *
 * Draft: everything. Once players can register, the rules of the game (mode, team size, number of questions,
 * timer, scoring, tie-break, level) are locked so people do not enter one contest and play another.
 * Dates, limits, name, description and rules text can still be adjusted until it goes Live.
 * From Live onwards only the wording (name, description, rules text) can be corrected.
 */
const SETTINGS = [
  'category',
  'participationMode',
  'allowedTeamSize',
  'numberOfQuestions',
  'timePerQuestionSeconds',
  'questionSelection',
  'scoringConfig',
  'tieBreakRules',
] as const;
const SCHEDULE_AND_LIMITS = ['startAt', 'endAt', 'registrationDeadline', 'maxTeams', 'maxPlayers'] as const;
const WORDING = ['name', 'description', 'rulesText', 'logo'] as const;

export function editableFields(status: CompetitionStatus): readonly string[] {
  switch (status) {
    case 'Draft':
      return [...WORDING, ...SCHEDULE_AND_LIMITS, ...SETTINGS];
    case 'Registration Open':
    case 'Registration Closed':
      return [...WORDING, ...SCHEDULE_AND_LIMITS];
    default:
      return [...WORDING];
  }
}

/** Fields in `updates` that are not editable at this status. */
export function lockedFields(status: CompetitionStatus, updates: Record<string, unknown>): string[] {
  const allowed = new Set(editableFields(status));
  return Object.keys(updates).filter((k) => !allowed.has(k));
}

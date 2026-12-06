export type CompetitionStatus = 'Draft' | 'Registration Open' | 'Registration Closed' | 'Live' | 'Completed' | 'Archived';

export interface ManagedCompetition {
  _id: string;
  name: string;
  description?: string;
  category: string;
  status: CompetitionStatus;
  participationMode: 'individual' | 'team';
  allowedTeamSize: number;
  numberOfQuestions: number;
  timePerQuestionSeconds: number;
  tieBreakRules?: 'fastestTime' | 'accuracy' | 'submissionOrder';
  rulesText?: string;
  startAt: string;
  endAt: string;
  registrationDeadline: string;
}

export interface CompetitionFormValues {
  name: string;
  description: string;
  category: string;
  participationMode: 'individual' | 'team';
  allowedTeamSize: string;
  numberOfQuestions: string;
  timePerQuestionSeconds: string;
  tieBreakRules: 'fastestTime' | 'accuracy' | 'submissionOrder';
  rulesText: string;
  startAt: string; // datetime-local, India time
  endAt: string;
  registrationDeadline: string;
}

const WORDING = ['name', 'description', 'rulesText'] as const;
const SCHEDULE = ['startAt', 'endAt', 'registrationDeadline'] as const;
const SETTINGS = ['category', 'participationMode', 'allowedTeamSize', 'numberOfQuestions', 'timePerQuestionSeconds', 'tieBreakRules'] as const;

/**
 * Which fields can still be edited at a status. Mirrors the server (backend/src/utils/competitionEdit.ts),
 * which is the one that actually enforces it; this only keeps the form from offering what would be refused.
 */
export function editableFormFields(status: CompetitionStatus): readonly (keyof CompetitionFormValues)[] {
  if (status === 'Draft') return [...WORDING, ...SCHEDULE, ...SETTINGS];
  if (status === 'Registration Open' || status === 'Registration Closed') return [...WORDING, ...SCHEDULE];
  return [...WORDING];
}

const IST_OFFSET = '+05:30';
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/** "2026-12-10T18:30" typed as India time becomes the matching UTC instant. */
export function istToIso(localValue: string): string {
  return new Date(`${localValue}:00${IST_OFFSET}`).toISOString();
}

/** A stored instant, shown in a datetime-local box as India time. */
export function isoToIstLocal(iso: string): string {
  return new Date(new Date(iso).getTime() + IST_OFFSET_MS).toISOString().slice(0, 16);
}

export const defaultFormValues = (): CompetitionFormValues => ({
  name: '',
  description: '',
  category: 'Class 10',
  participationMode: 'individual',
  allowedTeamSize: '1',
  numberOfQuestions: '20',
  timePerQuestionSeconds: '30',
  tieBreakRules: 'fastestTime',
  rulesText: '',
  startAt: '',
  endAt: '',
  registrationDeadline: '',
});

export function valuesFromCompetition(c: ManagedCompetition): CompetitionFormValues {
  return {
    name: c.name,
    description: c.description ?? '',
    category: c.category,
    participationMode: c.participationMode,
    allowedTeamSize: String(c.allowedTeamSize),
    numberOfQuestions: String(c.numberOfQuestions),
    timePerQuestionSeconds: String(c.timePerQuestionSeconds),
    tieBreakRules: c.tieBreakRules ?? 'fastestTime',
    rulesText: c.rulesText ?? '',
    startAt: isoToIstLocal(c.startAt),
    endAt: isoToIstLocal(c.endAt),
    registrationDeadline: isoToIstLocal(c.registrationDeadline),
  };
}

type ApiPayload = Record<string, string | number>;

/** Convert form text into what the API expects. */
export function toPayload(values: Partial<CompetitionFormValues>): ApiPayload {
  const out: ApiPayload = {};
  for (const [key, raw] of Object.entries(values) as [keyof CompetitionFormValues, string][]) {
    if (raw === undefined) continue;
    if (key === 'startAt' || key === 'endAt' || key === 'registrationDeadline') out[key] = istToIso(raw);
    else if (key === 'allowedTeamSize' || key === 'numberOfQuestions' || key === 'timePerQuestionSeconds') out[key] = Number(raw);
    else out[key] = raw;
  }
  return out;
}

/** Only the fields that changed (and are still editable) so a small edit sends a small request. */
export function changedPayload(initial: CompetitionFormValues, next: CompetitionFormValues, status: CompetitionStatus): ApiPayload {
  const editable = new Set<string>(editableFormFields(status));
  const changed: Partial<CompetitionFormValues> = {};
  for (const key of Object.keys(next) as (keyof CompetitionFormValues)[]) {
    if (editable.has(key) && next[key] !== initial[key]) (changed as Record<string, string>)[key] = next[key];
  }
  return toPayload(changed);
}

export const EDUCATION_LEVELS: readonly string[] = [
  'Junior KG',
  'Senior KG',
  ...Array.from({ length: 12 }, (_, i) => `Class ${i + 1}`),
  'Undergraduate',
  'Postgraduate',
  'PhD',
];

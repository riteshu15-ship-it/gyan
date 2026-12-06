// @vitest-environment node
import { describe, it, expect } from 'vitest';
import {
  changedPayload,
  defaultFormValues,
  editableFormFields,
  isoToIstLocal,
  istToIso,
  toPayload,
  valuesFromCompetition,
  type ManagedCompetition,
} from '@/lib/competitionForm';

const competition: ManagedCompetition = {
  _id: 'c1',
  name: 'Maths Olympiad',
  description: 'Fun',
  category: 'Class 8',
  status: 'Draft',
  participationMode: 'individual',
  allowedTeamSize: 1,
  numberOfQuestions: 10,
  timePerQuestionSeconds: 30,
  tieBreakRules: 'fastestTime',
  startAt: '2026-12-10T13:00:00.000Z', // 18:30 IST
  endAt: '2026-12-10T15:00:00.000Z',
  registrationDeadline: '2026-12-09T13:00:00.000Z',
};

describe('India time handling', () => {
  it('reads what a person types as India time, whatever their device time zone is', () => {
    expect(istToIso('2026-12-10T18:30')).toBe('2026-12-10T13:00:00.000Z');
    expect(istToIso('2026-12-10T00:15')).toBe('2026-12-09T18:45:00.000Z'); // crosses midnight in UTC
  });

  it('shows a stored time back as India time', () => {
    expect(isoToIstLocal('2026-12-10T13:00:00.000Z')).toBe('2026-12-10T18:30');
  });

  it('round-trips', () => {
    expect(istToIso(isoToIstLocal('2026-06-01T04:05:00.000Z'))).toBe('2026-06-01T04:05:00.000Z');
  });
});

describe('which fields can be edited', () => {
  it('everything in a Draft', () => {
    const f = editableFormFields('Draft');
    for (const k of ['name', 'category', 'participationMode', 'numberOfQuestions', 'timePerQuestionSeconds', 'startAt', 'rulesText']) {
      expect(f).toContain(k);
    }
  });

  it('game rules lock once registration opens, but wording and dates stay editable', () => {
    for (const status of ['Registration Open', 'Registration Closed'] as const) {
      const f = editableFormFields(status);
      expect(f).not.toContain('numberOfQuestions');
      expect(f).not.toContain('participationMode');
      expect(f).toContain('name');
      expect(f).toContain('startAt');
    }
  });

  it('only wording from Live onward', () => {
    for (const status of ['Live', 'Completed', 'Archived'] as const) {
      expect([...editableFormFields(status)].sort()).toEqual(['description', 'name', 'rulesText']);
    }
  });
});

describe('payloads', () => {
  it('converts form text to API values', () => {
    const p = toPayload({ numberOfQuestions: '12', startAt: '2026-12-10T18:30', name: 'X' });
    expect(p).toEqual({ numberOfQuestions: 12, startAt: '2026-12-10T13:00:00.000Z', name: 'X' });
  });

  it('an edit sends only what changed', () => {
    const initial = valuesFromCompetition(competition);
    const next = { ...initial, name: 'Maths Olympiad 2026' };
    expect(changedPayload(initial, next, 'Draft')).toEqual({ name: 'Maths Olympiad 2026' });
  });

  it('an edit never sends a locked field, even if the form value changed', () => {
    const initial = valuesFromCompetition({ ...competition, status: 'Registration Open' });
    const next = { ...initial, numberOfQuestions: '99', name: 'Renamed' };
    expect(changedPayload(initial, next, 'Registration Open')).toEqual({ name: 'Renamed' });
  });

  it('no changes means an empty payload', () => {
    const initial = valuesFromCompetition(competition);
    expect(changedPayload(initial, { ...initial }, 'Draft')).toEqual({});
  });

  it('new competitions start as a solo Draft with sensible defaults', () => {
    const d = defaultFormValues();
    expect(d.participationMode).toBe('individual');
    expect(d.allowedTeamSize).toBe('1');
    expect(d.numberOfQuestions).toBe('20');
  });
});

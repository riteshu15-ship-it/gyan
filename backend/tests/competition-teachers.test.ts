import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  findById: vi.fn(),
  find: vi.fn(),
  qCount: vi.fn(),
  qFind: vi.fn(),
  cqDelete: vi.fn().mockResolvedValue({}),
  cqInsert: vi.fn().mockResolvedValue([]),
  logAudit: vi.fn().mockResolvedValue(undefined),
  shared: vi.fn().mockResolvedValue(['admin-author-id']),
}));

vi.mock('../src/models/Competition.js', async (orig) => {
  const actual = await orig<typeof import('../src/models/Competition.js')>();
  return { ...actual, Competition: { create: mocks.create, findById: mocks.findById, find: mocks.find } };
});
vi.mock('../src/models/CompetitionQuestion.js', () => ({
  CompetitionQuestion: { deleteMany: mocks.cqDelete, insertMany: mocks.cqInsert, find: mocks.qFind },
}));
vi.mock('../src/models/Question.js', () => ({ Question: { countDocuments: mocks.qCount } }));
vi.mock('../src/services/audit.service.js', () => ({ logAudit: mocks.logAudit }));
vi.mock('../src/services/question.service.js', () => ({ getSharedAuthorIds: mocks.shared }));
vi.mock('../src/services/result.service.js', () => ({ finalizeCompetitionRanks: vi.fn() }));
vi.mock('../src/services/certificate.service.js', () => ({ issueCertificatesForCompetition: vi.fn().mockResolvedValue(undefined) }));

import {
  canManageCompetition,
  createAdminCompetition,
  updateAdminCompetition,
  updateCompetitionStatus,
  assignQuestionsToCompetition,
  getCompetitionQuestions,
  listManagedCompetitions,
} from '../src/services/admin.service.js';
import { editableFields, lockedFields } from '../src/utils/competitionEdit.js';
import { createCompetitionSchema, updateCompetitionSchema, assignQuestionsSchema, competitionStatusSchema } from '../src/validators/competition.validator.js';
import { app } from '../src/app.js';
import { generateAccessToken } from '../src/utils/jwt.js';

const teacher = { userId: 'teacher-1', role: 'teacher' as const };
const otherTeacher = { userId: 'teacher-2', role: 'teacher' as const };
const admin = { userId: 'admin-1', role: 'admin' as const };
const superAdmin = { userId: 'super-1', role: 'superAdmin' as const };

const futureIso = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();
const validInput = {
  name: 'Inter-School Quiz',
  description: 'A friendly contest',
  category: 'Class 8',
  participationMode: 'individual',
  allowedTeamSize: 1,
  numberOfQuestions: 10,
  timePerQuestionSeconds: 30,
  startAt: futureIso(10),
  endAt: futureIso(11),
  registrationDeadline: futureIso(9),
};

function comp(over: Record<string, unknown> = {}) {
  const doc: Record<string, unknown> = {
    _id: 'c1',
    name: 'Quiz',
    status: 'Draft',
    createdBy: 'teacher-1',
    startAt: new Date(futureIso(10)),
    endAt: new Date(futureIso(11)),
    registrationDeadline: new Date(futureIso(9)),
    numberOfQuestions: 5,
    save: vi.fn().mockResolvedValue(undefined),
    ...over,
  };
  return doc;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.create.mockImplementation(async (d: Record<string, unknown>) => ({ _id: { toString: () => 'new-id' }, ...d }));
  // assignQuestionsToCompetition reads the current questions with find(...).lean() before replacing them
  mocks.qFind.mockReturnValue({ lean: () => Promise.resolve([]) });
});

describe('who can manage a competition', () => {
  it('admins and superAdmins manage every competition, even ones with no owner', () => {
    expect(canManageCompetition(admin, { createdBy: 'teacher-1' })).toBe(true);
    expect(canManageCompetition(superAdmin, {})).toBe(true);
  });

  it('a teacher manages only their own', () => {
    expect(canManageCompetition(teacher, { createdBy: 'teacher-1' })).toBe(true);
    expect(canManageCompetition(otherTeacher, { createdBy: 'teacher-1' })).toBe(false);
  });

  it('a teacher cannot manage older competitions that have no owner', () => {
    expect(canManageCompetition(teacher, {})).toBe(false);
  });

  it('players never can', () => {
    expect(canManageCompetition({ userId: 'p', role: 'player' }, { createdBy: 'p' })).toBe(false);
  });
});

describe('creating', () => {
  it('a teacher creates a Draft they own, and it is audited with their role', async () => {
    const parsed = createCompetitionSchema.parse(validInput);
    const c = await createAdminCompetition(teacher, parsed);
    expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({ status: 'Draft', createdBy: 'teacher-1' }));
    expect(c).toMatchObject({ status: 'Draft', createdBy: 'teacher-1' });
    expect(mocks.logAudit).toHaveBeenCalledWith(expect.objectContaining({ action: 'COMPETITION_CREATE', details: expect.objectContaining({ role: 'teacher' }) }));
  });

  it('cannot smuggle in a status or owner', () => {
    expect(createCompetitionSchema.safeParse({ ...validInput, status: 'Live' }).success).toBe(false);
    expect(createCompetitionSchema.safeParse({ ...validInput, createdBy: 'someone-else' }).success).toBe(false);
  });

  it('rejects bad dates and settings', () => {
    expect(createCompetitionSchema.safeParse({ ...validInput, endAt: validInput.startAt }).success).toBe(false);
    expect(createCompetitionSchema.safeParse({ ...validInput, registrationDeadline: futureIso(12) }).success).toBe(false);
    expect(createCompetitionSchema.safeParse({ ...validInput, allowedTeamSize: 3 }).success).toBe(false);
    expect(createCompetitionSchema.safeParse({ ...validInput, timePerQuestionSeconds: 2 }).success).toBe(false);
    expect(createCompetitionSchema.safeParse({ ...validInput, name: 'ab' }).success).toBe(false);
  });

  it('accepts what the existing create form sends', () => {
    const r = createCompetitionSchema.safeParse({
      ...validInput,
      allowedTeamSize: '4',
      numberOfQuestions: '20',
      scoringConfig: { basePoints: 100, speedBonusMax: 50, penaltyWrong: 0 },
    });
    expect(r.success).toBe(true);
  });
});

describe('editing', () => {
  it('a teacher edits their own Draft', async () => {
    const doc = comp();
    mocks.findById.mockResolvedValue(doc);
    await updateAdminCompetition(teacher, 'c1', updateCompetitionSchema.parse({ name: 'Renamed contest', numberOfQuestions: 15 }));
    expect(doc.name).toBe('Renamed contest');
    expect(doc.numberOfQuestions).toBe(15);
    expect(doc.save).toHaveBeenCalled();
  });

  it("a teacher cannot edit another teacher's competition", async () => {
    mocks.findById.mockResolvedValue(comp({ createdBy: 'teacher-1' }));
    await expect(updateAdminCompetition(otherTeacher, 'c1', { name: 'Hijacked' })).rejects.toMatchObject({ statusCode: 403 });
  });

  it('a teacher cannot edit an admin-owned (ownerless) competition, but an admin can', async () => {
    mocks.findById.mockResolvedValue(comp({ createdBy: undefined }));
    await expect(updateAdminCompetition(teacher, 'c1', { name: 'Nope nope' })).rejects.toMatchObject({ statusCode: 403 });
    mocks.findById.mockResolvedValue(comp({ createdBy: undefined }));
    await expect(updateAdminCompetition(admin, 'c1', { name: 'Admin edit' })).resolves.toBeDefined();
  });

  it('cannot change the game rules once registration is open', async () => {
    mocks.findById.mockResolvedValue(comp({ status: 'Registration Open' }));
    await expect(updateAdminCompetition(teacher, 'c1', { numberOfQuestions: 50 })).rejects.toThrow(/cannot be changed/);
    mocks.findById.mockResolvedValue(comp({ status: 'Registration Open' }));
    await expect(updateAdminCompetition(teacher, 'c1', { name: 'Better title' })).resolves.toBeDefined();
  });

  it('from Live onward only wording can change', () => {
    expect(editableFields('Live')).toEqual(['name', 'description', 'rulesText', 'logo']);
    expect(lockedFields('Live', { startAt: 1, rulesText: 'x' })).toEqual(['startAt']);
    expect(lockedFields('Draft', { numberOfQuestions: 1, scoringConfig: {} })).toEqual([]);
  });

  it('checks the combined dates, not just the ones sent', async () => {
    mocks.findById.mockResolvedValue(comp());
    await expect(updateAdminCompetition(teacher, 'c1', { endAt: new Date(futureIso(1)) })).rejects.toThrow(/End must be after/);
  });

  it('rejects an empty edit and unknown or protected fields', async () => {
    mocks.findById.mockResolvedValue(comp());
    await expect(updateAdminCompetition(teacher, 'c1', {})).rejects.toThrow(/Nothing to update/);
    expect(updateCompetitionSchema.safeParse({ status: 'Live' }).success).toBe(false);
    expect(updateCompetitionSchema.safeParse({ createdBy: 'x' }).success).toBe(false);
  });
});

describe('status, questions and listing', () => {
  it('a teacher moves their own competition forward by the allowed steps only', async () => {
    mocks.findById.mockResolvedValue(comp());
    await expect(updateCompetitionStatus(teacher, 'c1', 'Registration Open')).resolves.toBeDefined();
    mocks.findById.mockResolvedValue(comp());
    await expect(updateCompetitionStatus(teacher, 'c1', 'Live')).rejects.toThrow(/Invalid competition status transition/);
  });

  it("a teacher cannot change the status of someone else's competition", async () => {
    mocks.findById.mockResolvedValue(comp({ createdBy: 'teacher-1' }));
    await expect(updateCompetitionStatus(otherTeacher, 'c1', 'Registration Open')).rejects.toMatchObject({ statusCode: 403 });
  });

  const ids = ['64f1234567890abcdef12345', '64f1234567890abcdef12346'];

  it('a teacher can assign questions that are visible to them', async () => {
    mocks.findById.mockResolvedValue(comp());
    // countDocuments is called three times: exist, visible to the teacher, typed-answer
    mocks.qCount.mockResolvedValueOnce(2).mockResolvedValueOnce(2).mockResolvedValueOnce(0);
    const r = await assignQuestionsToCompetition(teacher, 'c1', ids);
    expect(r.count).toBe(2);
    expect(mocks.cqInsert).toHaveBeenCalled();
  });

  it("a teacher cannot assign another teacher's private questions", async () => {
    mocks.findById.mockResolvedValue(comp());
    mocks.qCount.mockResolvedValueOnce(2).mockResolvedValueOnce(1); // both exist, but only one is visible
    await expect(assignQuestionsToCompetition(teacher, 'c1', ids)).rejects.toMatchObject({ statusCode: 403 });
    expect(mocks.cqInsert).not.toHaveBeenCalled();
  });

  it('nobody can swap questions once the game is Live', async () => {
    mocks.findById.mockResolvedValue(comp({ status: 'Live', createdBy: 'admin-1' }));
    await expect(assignQuestionsToCompetition(admin, 'c1', ids)).rejects.toThrow(/cannot be changed/);
  });

  it('typed-answer questions are refused for live competitions', async () => {
    mocks.findById.mockResolvedValue(comp());
    mocks.qCount.mockResolvedValueOnce(2).mockResolvedValueOnce(2).mockResolvedValueOnce(1);
    await expect(assignQuestionsToCompetition(teacher, 'c1', ids)).rejects.toThrow(/Typed-answer/);
  });

  it("only the owner (or an admin) can read a competition's questions with answers", async () => {
    mocks.findById.mockResolvedValue(comp({ createdBy: 'teacher-1' }));
    await expect(getCompetitionQuestions(otherTeacher, 'c1')).rejects.toMatchObject({ statusCode: 403 });
  });

  it('teachers list only their own competitions; admins list all', async () => {
    const chain = { sort: () => ({ limit: () => ({ lean: () => Promise.resolve([]) }) }) };
    mocks.find.mockReturnValue(chain);
    await listManagedCompetitions(teacher);
    expect(mocks.find).toHaveBeenLastCalledWith({ createdBy: 'teacher-1' });
    await listManagedCompetitions(admin);
    expect(mocks.find).toHaveBeenLastCalledWith({});
  });

  it('validates the status and the question list', () => {
    expect(competitionStatusSchema.safeParse({ status: 'Live' }).success).toBe(true);
    expect(competitionStatusSchema.safeParse({ status: 'Open' }).success).toBe(false);
    expect(assignQuestionsSchema.safeParse({ questionIds: [] }).success).toBe(false);
    expect(assignQuestionsSchema.safeParse({ questionIds: ['nope'] }).success).toBe(false);
    expect(assignQuestionsSchema.safeParse({ questionIds: [ids[0], ids[0]] }).success).toBe(false);
  });
});

describe('competition management routes', () => {
  const token = (role: 'player' | 'teacher' | 'admin') => generateAccessToken({ userId: 'u1', role });

  it('need a signed-in user, and players are refused', async () => {
    expect((await request(app).post('/api/admin/competitions').send(validInput)).status).toBe(401);
    const asPlayer = await request(app).post('/api/admin/competitions').set('Authorization', `Bearer ${token('player')}`).send(validInput);
    expect(asPlayer.status).toBe(403);
    expect((await request(app).get('/api/admin/competitions').set('Authorization', `Bearer ${token('player')}`)).status).toBe(403);
  });

  it('let a teacher create (201) and list their competitions', async () => {
    const created = await request(app).post('/api/admin/competitions').set('Authorization', `Bearer ${token('teacher')}`).send(validInput);
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({ status: 'Draft', createdBy: 'u1' });

    mocks.find.mockReturnValue({ sort: () => ({ limit: () => ({ lean: () => Promise.resolve([{ _id: 'c1', name: 'Mine' }]) }) }) });
    const list = await request(app).get('/api/admin/competitions').set('Authorization', `Bearer ${token('teacher')}`);
    expect(list.status).toBe(200);
    expect(list.body.data).toHaveLength(1);
  });

  it('refuse a create request that tries to set the status', async () => {
    const res = await request(app).post('/api/admin/competitions').set('Authorization', `Bearer ${token('teacher')}`).send({ ...validInput, status: 'Live' });
    expect(res.status).toBe(400);
  });

  it('keep the rest of the admin area closed to teachers', async () => {
    for (const path of ['/api/admin/stats', '/api/admin/users', '/api/admin/audit-logs', '/api/admin/teachers']) {
      const res = await request(app).get(path).set('Authorization', `Bearer ${token('teacher')}`);
      expect(res.status).toBe(403);
    }
  });
});
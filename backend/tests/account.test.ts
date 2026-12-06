import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';

const mocks = vi.hoisted(() => ({
  findById: vi.fn(),
  updateOne: vi.fn().mockResolvedValue({}),
  teamUpdateMany: vi.fn().mockResolvedValue({}),
  memberFind: vi.fn(),
  deleteMany: vi.fn().mockResolvedValue({}),
  logAudit: vi.fn().mockResolvedValue(undefined),
  verify: vi.fn(),
}));

vi.mock('../src/models/User.js', () => ({
  User: { findById: mocks.findById, updateOne: mocks.updateOne },
}));
vi.mock('../src/models/Team.js', () => ({ Team: { updateMany: mocks.teamUpdateMany } }));
vi.mock('../src/models/TeamMember.js', () => ({
  TeamMember: { find: mocks.memberFind },
}));
vi.mock('../src/models/Notification.js', () => ({ Notification: { deleteMany: mocks.deleteMany } }));
vi.mock('../src/models/ClassMember.js', () => ({ ClassMember: { deleteMany: mocks.deleteMany } }));
vi.mock('../src/models/JoinRequest.js', () => ({ JoinRequest: { deleteMany: mocks.deleteMany } }));
vi.mock('../src/models/Invitation.js', () => ({ Invitation: { deleteMany: mocks.deleteMany } }));
vi.mock('../src/services/audit.service.js', () => ({ logAudit: mocks.logAudit }));
vi.mock('../src/utils/password.js', () => ({
  hashPassword: vi.fn().mockResolvedValue('hashed-random'),
  verifyPassword: mocks.verify,
}));

import { deleteOwnAccount, deletedEmailFor, DELETED_USER_NAME } from '../src/services/account.service.js';
import { app } from '../src/app.js';
import { deleteAccountSchema, updateProfileSchema } from '../src/validators/user.validator.js';

const USER_ID = '64f1234567890abcdef12345';

function selectable<T>(value: T) {
  return { select: () => Promise.resolve(value) };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.memberFind.mockReturnValue({ select: () => ({ lean: () => Promise.resolve([{ teamId: 'team-1' }]) }) });
});

describe('deleteOwnAccount', () => {
  it('rejects a wrong password and changes nothing', async () => {
    mocks.findById.mockReturnValue(selectable({ role: 'player', name: 'Aarav Sharma', password: 'h' }));
    mocks.verify.mockResolvedValue(false);
    await expect(deleteOwnAccount(USER_ID, 'nope')).rejects.toMatchObject({ statusCode: 401 });
    expect(mocks.updateOne).not.toHaveBeenCalled();
  });

  it('refuses admins and super admins', async () => {
    for (const role of ['admin', 'superAdmin']) {
      mocks.findById.mockReturnValue(selectable({ role, name: 'Boss', password: 'h' }));
      await expect(deleteOwnAccount(USER_ID, 'pw')).rejects.toMatchObject({ statusCode: 403 });
    }
    expect(mocks.updateOne).not.toHaveBeenCalled();
  });

  it('is a 404 for an account that is already deleted', async () => {
    mocks.findById.mockReturnValue(selectable({ role: 'player', deletedAt: new Date() }));
    await expect(deleteOwnAccount(USER_ID, 'pw')).rejects.toMatchObject({ statusCode: 404 });
  });

  it('erases personal data, anonymises the user and removes personal records', async () => {
    mocks.findById.mockReturnValue(selectable({ role: 'player', name: 'Aarav Sharma', password: 'h' }));
    mocks.verify.mockResolvedValue(true);

    await deleteOwnAccount(USER_ID, 'correct', '1.2.3.4');

    const [filter, update] = mocks.updateOne.mock.calls[0];
    expect(String(filter._id)).toBe(USER_ID);
    expect(update.$set).toMatchObject({
      name: DELETED_USER_NAME,
      email: deletedEmailFor(USER_ID),
      isActive: false,
      hideFromLeaderboards: true,
    });
    for (const field of ['phone', 'photo', 'institution', 'city', 'guardianName', 'guardianEmail', 'refreshToken', 'passwordResetToken']) {
      expect(update.$unset).toHaveProperty(field);
    }
    expect(mocks.deleteMany).toHaveBeenCalledTimes(4); // notifications, classes, join requests, invitations
    expect(mocks.teamUpdateMany.mock.calls[0][0].name).toBe('Aarav Sharma (Solo)');
    expect(mocks.teamUpdateMany.mock.calls[0][1].$set.name).toBe(`${DELETED_USER_NAME} (Solo)`);
    expect(mocks.logAudit).toHaveBeenCalledWith(expect.objectContaining({ action: 'ACCOUNT_DELETED' }));
  });
});

describe('Account deletion API and validators', () => {
  it('DELETE /api/users/me needs a signed-in user', async () => {
    const res = await request(app).delete('/api/users/me').send({ password: 'x' });
    expect(res.status).toBe(401);
  });

  it('requires the password to confirm', () => {
    expect(deleteAccountSchema.safeParse({}).success).toBe(false);
    expect(deleteAccountSchema.safeParse({ password: 'secret' }).success).toBe(true);
  });

  it('lets a profile opt in or out of public leaderboards', () => {
    expect(updateProfileSchema.safeParse({ hideFromLeaderboards: true }).success).toBe(true);
    expect(updateProfileSchema.safeParse({ hideFromLeaderboards: 'yes' }).success).toBe(false);
  });
});

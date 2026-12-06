import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Team } from '../models/Team.js';
import { TeamMember } from '../models/TeamMember.js';
import { Notification } from '../models/Notification.js';
import { ClassMember } from '../models/ClassMember.js';
import { JoinRequest } from '../models/JoinRequest.js';
import { Invitation } from '../models/Invitation.js';
import { AppError } from '../utils/AppError.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { logger } from '../utils/logger.js';
import { revokeUserSessions } from '../utils/tokenRevocation.js';
import { logAudit } from './audit.service.js';

export const DELETED_USER_NAME = 'Deleted user';

/** The address a deleted account is rewritten to: unique, and never deliverable. */
export function deletedEmailFor(userId: string): string {
  return `deleted-${userId}@deleted.invalid`;
}

/**
 * "Delete my account and data".
 *
 * Personal data is erased: name, email, phone, photo, school, city, guardian details and sign-in
 * credentials are removed, and notifications, class memberships, invitations and join requests are
 * deleted. Competition and quiz records are kept so other players' scores and ranks stay correct,
 * but they now point at an anonymous "Deleted user", so they can no longer be tied to a person.
 * Certificates stay verifiable and show the same anonymous name.
 *
 * Staff accounts that run the platform (admin, superAdmin) cannot delete themselves, so the
 * platform is never left without an owner; another superAdmin can deactivate them.
 */
export async function deleteOwnAccount(userId: string, password: string, ipAddress?: string): Promise<void> {
  const user = await User.findById(userId).select('+password');
  if (!user || user.deletedAt) throw AppError.notFound('Account not found');

  if (user.role === 'admin' || user.role === 'superAdmin') {
    throw AppError.forbidden('Admin accounts cannot be deleted here. Ask a super admin to deactivate it.');
  }

  const matches = await verifyPassword(user.password, password).catch(() => false);
  if (!matches) throw AppError.unauthorized('Password is incorrect');

  const oldName = user.name;
  const oldPhoto = user.photo;
  const id = new mongoose.Types.ObjectId(userId);

  // Solo competition entries are named "<Full Name> (Solo)": remove the name from those teams
  const memberships = await TeamMember.find({ userId: id }).select('teamId').lean();
  await anonymiseSoloTeams(
    memberships.map((m) => m.teamId),
    oldName
  );

  await Promise.all([
    Notification.deleteMany({ receiverId: id }),
    ClassMember.deleteMany({ userId: id }),
    JoinRequest.deleteMany({ userId: id }),
    Invitation.deleteMany({ $or: [{ senderId: id }, { receiverId: id }] }),
  ]);

  const randomPassword = await hashPassword(crypto.randomBytes(32).toString('hex'));
  await User.updateOne(
    { _id: id },
    {
      $set: {
        name: DELETED_USER_NAME,
        email: deletedEmailFor(userId),
        password: randomPassword,
        isActive: false,
        isEmailVerified: false,
        hideFromLeaderboards: true,
        deletedAt: new Date(),
      },
      $unset: {
        phone: '',
        photo: '',
        institution: '',
        city: '',
        state: '',
        dateOfBirth: '',
        guardianName: '',
        guardianPhone: '',
        guardianEmail: '',
        guardianConsentAt: '',
        refreshToken: '',
        emailVerificationToken: '',
        emailVerificationExpires: '',
        passwordResetToken: '',
        passwordResetExpires: '',
        lockUntil: '',
      },
    }
  );

  // Sign the person out everywhere straight away (access tokens would otherwise live on briefly)
  revokeUserSessions(userId);

  // The profile photo is personal data too: remove it from Cloudinary, not just from our database.
  // A failure here must not undo the deletion, so it is logged and the rest carries on.
  if (oldPhoto) {
    try {
      const { cloudinary } = await import('../config/cloudinary.js');
      await cloudinary.uploader.destroy(`gyan26/avatars/user_${userId}`, { invalidate: true });
    } catch (err) {
      logger.error({ err, userId }, 'Could not remove the avatar from Cloudinary');
    }
  }

  // The audit trail keeps the user id only (no personal data)
  await logAudit({ userId: id, action: 'ACCOUNT_DELETED', entityType: 'User', entityId: userId, ipAddress });
  logger.info({ userId }, 'Account deleted and personal data erased');
}

/**
 * Rename the person's solo teams to "Deleted user (Solo)".
 * Team names are unique per category, so when another deleted user already took that name in the
 * same category the shared rename collides. Fall back to one team at a time with a unique suffix,
 * so deleting an account can never fail because someone else deleted theirs first.
 */
async function anonymiseSoloTeams(teamIds: any[], oldName: string): Promise<void> {
  const filter = { _id: { $in: teamIds }, name: `${oldName} (Solo)` };
  try {
    await Team.updateMany(filter, { $set: { name: `${DELETED_USER_NAME} (Solo)` } });
  } catch (err) {
    if ((err as { code?: number }).code !== 11000) throw err;
    const teams = await Team.find(filter).select('_id').lean();
    for (const team of teams) {
      await Team.updateOne(
        { _id: team._id },
        { $set: { name: `${DELETED_USER_NAME} (Solo) #${team._id.toString().slice(-6)}` } }
      );
    }
  }
}

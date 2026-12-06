import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Team } from '../models/Team.js';
import { Competition, isValidTransition, type CompetitionStatus } from '../models/Competition.js';
import { CompetitionQuestion } from '../models/CompetitionQuestion.js';
import { Question } from '../models/Question.js';
import { Quiz } from '../models/Quiz.js';
import { AppError } from '../utils/AppError.js';
import { hashPassword } from '../utils/password.js';
import { sendTeacherInviteEmail } from './email.service.js';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';
import { logAudit } from './audit.service.js';
import { finalizeCompetitionRanks } from './result.service.js';
import { issueCertificatesForCompetition } from './certificate.service.js';
import type { UserRole } from '../types/index.js';
import { lockedFields } from '../utils/competitionEdit.js';
import { getSharedAuthorIds } from './question.service.js';
import type { CreateCompetitionInput, UpdateCompetitionInput } from '../validators/competition.validator.js';

/** Questions a teacher may use: their own plus those written by the shared (admin) authors. */
async function visibleToTeacherFilter(userId: string) {
  const sharedIds = await getSharedAuthorIds();
  return { $or: [{ createdBy: userId }, { createdBy: { $in: sharedIds } }] };
}

export async function getDashboardStats() {
  const [
    totalUsers,
    activeUsers,
    totalTeams,
    activeTeams,
    totalCompetitions,
    liveCompetitions,
    completedCompetitions,
    totalQuestions,
    totalTeachers,
    totalQuizzes,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ isActive: true }),
    Team.countDocuments(),
    Team.countDocuments({ status: 'active' }),
    Competition.countDocuments(),
    Competition.countDocuments({ status: 'Live' }),
    Competition.countDocuments({ status: 'Completed' }),
    Question.countDocuments({ status: 'published' }),
    User.countDocuments({ role: 'teacher' }),
    Quiz.countDocuments({ status: 'published' }),
  ]);

  return {
    totalUsers,
    activeUsers,
    totalTeams,
    activeTeams,
    totalCompetitions,
    liveCompetitions,
    completedCompetitions,
    totalQuestions,
    totalTeachers,
    totalQuizzes,
    certificatesIssued: 0, // In Phase 6 will count real certificates
  };
}

export async function getUsersList(params: {
  search?: string;
  role?: string;
  educationLevel?: string;
  page?: number;
  limit?: number;
}) {
  const { search, role, educationLevel, page = 1, limit = 20 } = params;

  const filter: Record<string, unknown> = {};

  if (role && role !== 'all') {
    filter.role = role;
  }
  if (educationLevel && educationLevel !== 'all') {
    filter.educationLevel = educationLevel;
  }
  if (search && search.trim()) {
    const rx = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { phone: search.trim() }];
  }

  const skip = (page - 1) * limit;

  const [users, total] = await Promise.all([
    User.find(filter)
      .select('name email phone role educationLevel institution city state country isEmailVerified isActive lastLoginAt createdAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  return {
    users,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function updateUserRole(
  superAdminId: string,
  targetUserId: string,
  newRole: UserRole,
  ipAddress?: string
) {
  const superAdmin = await User.findById(superAdminId);
  if (!superAdmin || superAdmin.role !== 'superAdmin') {
    throw AppError.forbidden('Only superAdmin can change user roles.');
  }

  if (superAdminId === targetUserId) {
    throw AppError.badRequest('You cannot change your own role. Ask another superAdmin.');
  }

  const user = await User.findById(targetUserId);
  if (!user) {
    throw AppError.notFound('User not found');
  }

  const oldRole = user.role;
  user.role = newRole;
  await user.save();

  await logAudit({
    userId: superAdminId,
    action: 'USER_ROLE_CHANGE',
    entityType: 'User',
    entityId: targetUserId,
    details: { oldRole, newRole, targetEmail: user.email },
    ipAddress,
  });

  return user.toPublicJSON();
}

export async function toggleUserStatus(
  adminId: string,
  targetUserId: string,
  isActive: boolean,
  ipAddress?: string
) {
  if (adminId === targetUserId) {
    throw AppError.badRequest('You cannot disable your own admin account.');
  }

  const user = await User.findById(targetUserId);
  if (!user) {
    throw AppError.notFound('User not found');
  }

  user.isActive = isActive;
  await user.save();

  await logAudit({
    userId: adminId,
    action: isActive ? 'USER_ACTIVATE' : 'USER_DEACTIVATE',
    entityType: 'User',
    entityId: targetUserId,
    details: { targetEmail: user.email, isActive },
    ipAddress,
  });

  return { message: `User status updated to ${isActive ? 'active' : 'inactive'}` };
}

// ─── Competitions (teachers, admins and superAdmins) ─────────────────
//
// Admins and superAdmins manage every competition. A teacher can create competitions and
// manage (edit, open registration, assign questions, advance the status of) their OWN.
// Competitions created before owners were recorded belong to the admins.

type Actor = { userId: string; role: UserRole };

const isModeratorRole = (role: UserRole) => role === 'admin' || role === 'superAdmin';

/** May this person manage this competition? Admins: any. Teachers: only ones they created. */
export function canManageCompetition(actor: Actor, comp: { createdBy?: mongoose.Types.ObjectId | string }): boolean {
  if (isModeratorRole(actor.role)) return true;
  return actor.role === 'teacher' && comp.createdBy !== undefined && comp.createdBy.toString() === actor.userId;
}

async function loadManageableCompetition(actor: Actor, competitionId: string) {
  const comp = await Competition.findById(competitionId);
  if (!comp) throw AppError.notFound('Competition not found');
  if (!canManageCompetition(actor, comp)) {
    throw AppError.forbidden('You can only manage competitions you created.');
  }
  return comp;
}

/** Competitions the person can manage, newest first. Includes Drafts (the public list hides them). */
export async function listManagedCompetitions(actor: Actor) {
  const filter = isModeratorRole(actor.role) ? {} : { createdBy: actor.userId };
  return Competition.find(filter).sort({ createdAt: -1 }).limit(200).lean();
}

export async function createAdminCompetition(actor: Actor, data: CreateCompetitionInput, ipAddress?: string) {
  const comp = await Competition.create({
    ...data,
    status: 'Draft',
    createdBy: actor.userId,
  });

  await logAudit({
    userId: actor.userId,
    action: 'COMPETITION_CREATE',
    entityType: 'Competition',
    entityId: comp._id.toString(),
    details: { name: comp.name, category: comp.category, role: actor.role },
    ipAddress,
  });

  return comp;
}

export async function updateAdminCompetition(
  actor: Actor,
  competitionId: string,
  updates: UpdateCompetitionInput,
  ipAddress?: string
) {
  const comp = await loadManageableCompetition(actor, competitionId);

  const locked = lockedFields(comp.status, updates);
  if (locked.length > 0) {
    throw AppError.badRequest(
      `These cannot be changed while the competition is "${comp.status}": ${locked.join(', ')}.`
    );
  }
  if (Object.keys(updates).length === 0) throw AppError.badRequest('Nothing to update.');

  // Check the dates as they will be after the edit, not just the ones sent
  const startAt = updates.startAt ?? comp.startAt;
  const endAt = updates.endAt ?? comp.endAt;
  const deadline = updates.registrationDeadline ?? comp.registrationDeadline;
  if (endAt <= startAt) throw AppError.badRequest('End must be after the start.');
  if (deadline > startAt) throw AppError.badRequest('Registration must close before the competition starts.');

  Object.assign(comp, updates);
  await comp.save();

  await logAudit({
    userId: actor.userId,
    action: 'COMPETITION_UPDATE',
    entityType: 'Competition',
    entityId: competitionId,
    details: { fields: Object.keys(updates), role: actor.role },
    ipAddress,
  });

  return comp;
}

export async function updateCompetitionStatus(
  actor: Actor,
  competitionId: string,
  newStatus: CompetitionStatus,
  ipAddress?: string
) {
  const comp = await loadManageableCompetition(actor, competitionId);

  if (!isValidTransition(comp.status, newStatus)) {
    throw AppError.badRequest(
      `Invalid competition status transition from "${comp.status}" to "${newStatus}".`
    );
  }

  // Reopening is only useful (and only works) while the deadline is still in the future
  if (comp.status === 'Registration Closed' && newStatus === 'Registration Open') {
    const now = new Date();
    if (comp.registrationDeadline <= now) {
      throw AppError.badRequest('The registration deadline has passed. Edit the competition to set a later deadline, then reopen registration.');
    }
    if (comp.startAt <= now) {
      throw AppError.badRequest('This competition has already reached its start time, so registration cannot be reopened.');
    }
  }

  const previousStatus = comp.status;
  comp.status = newStatus;
  await comp.save();

  if (newStatus === 'Completed') {
    await finalizeCompetitionRanks(competitionId);
    // Asynchronously issue official PDF certificates for all participating players
    issueCertificatesForCompetition(competitionId).catch((err) =>
      console.error('Error generating certificates upon tournament completion:', err)
    );
  }

  await logAudit({
    userId: actor.userId,
    action: 'COMPETITION_STATUS_TRANSITION',
    entityType: 'Competition',
    entityId: competitionId,
    details: { previousStatus, newStatus, role: actor.role },
    ipAddress,
  });

  return comp;
}

export async function assignQuestionsToCompetition(
  actor: Actor,
  competitionId: string,
  questionIds: string[],
  ipAddress?: string
) {
  const comp = await loadManageableCompetition(actor, competitionId);

  // Questions are fixed once the game is running
  if (comp.status === 'Live' || comp.status === 'Completed' || comp.status === 'Archived') {
    throw AppError.badRequest(`Questions cannot be changed while the competition is "${comp.status}".`);
  }

  // Teachers can only use questions they can see: their own plus the shared admin bank
  if (!isModeratorRole(actor.role)) {
    const allowed = await Question.countDocuments({
      _id: { $in: questionIds },
      ...(await visibleToTeacherFilter(actor.userId)),
    });
    if (allowed !== new Set(questionIds).size) {
      throw AppError.forbidden('Some of these questions are not available to you.');
    }
  }

  // Live competitions are answered by tapping options, so typed-answer questions are solo-only
  const typedCount = await Question.countDocuments({
    _id: { $in: questionIds },
    type: { $in: ['text_answer', 'fill_blank'] },
  });
  if (typedCount > 0) {
    throw AppError.badRequest('Typed-answer questions can only be used in quizzes and practice, not live competitions.');
  }

  // Clear existing questions for competition
  await CompetitionQuestion.deleteMany({ competitionId: comp._id });

  // Bulk insert
  const docs = questionIds.map((qId, idx) => ({
    competitionId: comp._id,
    questionId: new mongoose.Types.ObjectId(qId),
    order: idx + 1,
  }));

  await CompetitionQuestion.insertMany(docs);

  comp.numberOfQuestions = questionIds.length;
  await comp.save();

  await logAudit({
    userId: actor.userId,
    action: 'COMPETITION_QUESTIONS_ASSIGN',
    entityType: 'Competition',
    entityId: competitionId,
    details: { questionCount: questionIds.length, role: actor.role },
    ipAddress,
  });

  return { message: `Assigned ${questionIds.length} questions to competition`, count: questionIds.length };
}

export async function getCompetitionQuestions(actor: Actor, competitionId: string) {
  await loadManageableCompetition(actor, competitionId);

  const list = await CompetitionQuestion.find({ competitionId })
    .populate({
      path: 'questionId',
      select: '+correctAnswers +explanation',
      populate: { path: 'subjectId', select: 'name code' },
    })
    .sort({ order: 1 })
    .lean();

  return list;
}

// ─── Teachers (superAdmin only) ───────────────────────────────

export interface CreateTeacherInput {
  name: string;
  email: string;
  phone?: string;
  institution?: string;
}

async function issueSetupToken(user: InstanceType<typeof User>): Promise<string> {
  const token = crypto.randomBytes(32).toString('hex');
  user.passwordResetToken = crypto.createHash('sha256').update(token).digest('hex');
  user.passwordResetExpires = new Date(Date.now() + 48 * 60 * 60 * 1000); // 48h
  await user.save();
  return token;
}

/**
 * superAdmin adds a teacher. The teacher gets an email with a one-time link to choose
 * their own password - no password is ever typed, shown or emailed in plain text.
 */
export async function createTeacher(
  superAdminId: string,
  input: CreateTeacherInput,
  ipAddress?: string
) {
  const creator = await User.findById(superAdminId);
  if (!creator || creator.role !== 'superAdmin') {
    throw AppError.forbidden('Only superAdmin can add teachers.');
  }

  if (await User.findOne({ email: input.email })) {
    throw AppError.conflict('An account with this email already exists. Use "Users & Roles" to make that person a teacher.');
  }
  if (input.phone && (await User.findOne({ phone: input.phone }))) {
    throw AppError.conflict('An account with this phone number already exists');
  }

  const user = await User.create({
    name: input.name,
    email: input.email,
    phone: input.phone,
    institution: input.institution,
    role: 'teacher',
    // Unusable random password until the teacher sets their own via the invite link
    password: await hashPassword(crypto.randomBytes(32).toString('hex') + 'aA1!'),
    isEmailVerified: true, // the invite email itself proves ownership
    createdBy: creator._id,
  });

  const token = await issueSetupToken(user);
  let emailSent = true;
  try {
    await sendTeacherInviteEmail(user, token, creator.name);
  } catch (err) {
    emailSent = false;
    logger.error({ err, userId: user._id }, 'Failed to send teacher invite email');
  }

  await logAudit({
    userId: superAdminId,
    action: 'TEACHER_CREATE',
    entityType: 'User',
    entityId: user._id.toString(),
    details: { email: user.email, name: user.name, emailSent },
    ipAddress,
  });

  return {
    teacher: user.toPublicJSON(),
    emailSent,
    // Convenience for local development only; never exposed in production
    setupLink:
      env.NODE_ENV !== 'production'
        ? `${env.FRONTEND_URL}/reset-password?token=${encodeURIComponent(token)}`
        : undefined,
  };
}

export async function resendTeacherInvite(superAdminId: string, teacherId: string, ipAddress?: string) {
  const creator = await User.findById(superAdminId);
  if (!creator || creator.role !== 'superAdmin') {
    throw AppError.forbidden('Only superAdmin can invite teachers.');
  }
  const user = await User.findById(teacherId);
  if (!user || user.role !== 'teacher') {
    throw AppError.notFound('Teacher not found');
  }

  const token = await issueSetupToken(user);
  await sendTeacherInviteEmail(user, token, creator.name);

  await logAudit({
    userId: superAdminId,
    action: 'TEACHER_INVITE_RESEND',
    entityType: 'User',
    entityId: teacherId,
    details: { email: user.email },
    ipAddress,
  });

  return {
    message: 'Invite sent',
    setupLink:
      env.NODE_ENV !== 'production'
        ? `${env.FRONTEND_URL}/reset-password?token=${encodeURIComponent(token)}`
        : undefined,
  };
}

export async function listTeachers() {
  const teachers = await User.find({ role: 'teacher' })
    .select('name email phone institution isActive isEmailVerified lastLoginAt createdAt')
    .sort({ createdAt: -1 })
    .lean();

  const counts = await Quiz.aggregate([
    { $match: { createdBy: { $in: teachers.map((t) => t._id) } } },
    { $group: { _id: { teacher: '$createdBy', status: '$status' }, n: { $sum: 1 } } },
  ]);
  const byTeacher = new Map<string, { quizzes: number; published: number }>();
  for (const c of counts) {
    const key = c._id.teacher.toString();
    const row = byTeacher.get(key) ?? { quizzes: 0, published: 0 };
    row.quizzes += c.n;
    if (c._id.status === 'published') row.published += c.n;
    byTeacher.set(key, row);
  }

  return teachers.map((t) => ({
    ...t,
    quizCount: byTeacher.get(t._id.toString())?.quizzes ?? 0,
    publishedQuizCount: byTeacher.get(t._id.toString())?.published ?? 0,
  }));
}

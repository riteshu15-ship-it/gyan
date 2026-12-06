import crypto from 'node:crypto';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../utils/jwt.js';
import { sendPasswordResetEmail } from './email.service.js';
import { verifyRegistrationOtp } from './otp.service.js';
import { logger } from '../utils/logger.js';
import { cleanPhone, phoneVariants } from '../utils/phone.js';
import { afterFailure, isLocked, minutesLeft } from '../utils/lockout.js';
import { revokeUserSessions } from '../utils/tokenRevocation.js';
import type { IUser, TokenPair, PublicUser } from '../types/index.js';
import type { RegisterInput } from '../validators/auth.validator.js';

// ─── Helper: calculate age from DOB ──────────────────────────
function calculateAge(dob: Date): number {
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age;
}

// ─── Helper: refresh tokens are stored hashed ────────────────
// A leaked database (or backup) must not hand out working sessions, so only the SHA-256 of the
// refresh token is kept. Existing sessions stored in plain text stop matching and simply sign in again.
function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function sameHash(a: string | undefined, b: string): boolean {
  if (!a || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

// A real hash to verify against when the account does not exist, so "unknown email" takes as long
// as "wrong password" and response time cannot be used to discover which emails are registered.
let dummyHash: Promise<string> | null = null;
function getDummyHash(): Promise<string> {
  dummyHash ??= hashPassword(crypto.randomBytes(16).toString('hex'));
  return dummyHash;
}

// ─── Helper: generate token pair for a user ──────────────────
function generateTokens(user: IUser): TokenPair {
  const payload = { userId: user._id.toString(), role: user.role };
  return {
    accessToken: generateAccessToken(payload),
    refreshToken: generateRefreshToken(payload),
  };
}

/**
 * Register a new user account.
 *
 * - Checks for duplicate email/phone
 * - Verifies the emailed 6-digit code (proves the email is theirs)
 * - Hashes password with argon2
 * - Enforces guardian fields for minors
 * - Returns token pair and public user
 */
export async function register(
  data: RegisterInput
): Promise<{ tokens: TokenPair; user: PublicUser }> {
  // Check for existing email
  const existingEmail = await User.findOne({ email: data.email });
  if (existingEmail) {
    throw AppError.conflict('An account with this email already exists');
  }

  // Check for existing phone
  if (data.phone) {
    const existingPhone = await User.findOne({ phone: { $in: phoneVariants(cleanPhone(data.phone)) } });
    if (existingPhone) {
      throw AppError.conflict('An account with this phone number already exists');
    }
  }

  // Calculate minor status and check the guardian details BEFORE the one-time code is consumed,
  // so a missing field does not burn the code and force the person to request a new one.
  const dob = new Date(data.dateOfBirth);
  const age = calculateAge(dob);
  const isMinor = age < 18;
  if (isMinor && (!data.guardianName || !data.guardianPhone || !data.guardianEmail)) {
    throw AppError.badRequest('Guardian name, phone, and email are required for users under 18');
  }

  // Prove they own the email: the code from POST /auth/register/send-otp (single use)
  await verifyRegistrationOtp(data.email, data.otp);

  // Hash password
  const hashedPassword = await hashPassword(data.password);

  // Build user document
  const userData: Partial<IUser> = {
    name: data.name,
    email: data.email,
    phone: data.phone,
    password: hashedPassword,
    dateOfBirth: dob,
    educationLevel: data.educationLevel,
    institution: data.institution,
    city: data.city,
    state: data.state,
    country: data.country,
    // The emailed code already proved ownership of this address
    isEmailVerified: true,
  };

  // Guardian fields for minors
  if (isMinor) {
    userData.guardianName = data.guardianName;
    userData.guardianPhone = data.guardianPhone;
    userData.guardianEmail = data.guardianEmail;
    userData.guardianConsentAt = new Date();
  }

  const user = await User.create(userData);

  // Generate tokens
  const tokens = generateTokens(user);

  // Save (hashed) refresh token to user
  user.refreshToken = hashToken(tokens.refreshToken);
  await user.save();

  logger.info({ userId: user._id }, 'User registered');

  return { tokens, user: user.toPublicJSON() };
}

/**
 * Authenticate a user by email or phone + password.
 *
 * Returns token pair and public user data.
 */
export async function login(
  identifier: string,
  password: string
): Promise<{ tokens: TokenPair; user: PublicUser }> {
  // Determine whether identifier is email or phone
  const trimmed = identifier.trim();
  const isEmail = trimmed.includes('@');
  // Phones are stored with or without +91, so check both spellings of the cleaned number
  const query = isEmail ? { email: trimmed.toLowerCase() } : { phone: { $in: phoneVariants(cleanPhone(trimmed)) } };

  const user = await User.findOne(query).select('+password +failedLoginAttempts +lockUntil');
  if (!user) {
    // Spend the same time as a real password check (see getDummyHash)
    await verifyPassword(await getDummyHash(), password).catch(() => false);
    throw AppError.unauthorized('Invalid email or password');
  }

  // Per-account lockout (the IP limiter alone cannot stop guesses spread across many IPs)
  if (isLocked(user)) {
    throw new AppError(
      `Too many failed sign-in attempts. Try again in ${minutesLeft(user)} minute(s) or reset your password.`,
      429,
      'ACCOUNT_LOCKED'
    );
  }

  // Verify password FIRST so that account state is never revealed to someone
  // who does not know the password.
  const isMatch = await verifyPassword(user.password, password).catch(() => false);
  if (!isMatch) {
    const next = afterFailure(user);
    await User.updateOne(
      { _id: user._id },
      next.lockUntil
        ? { $set: { failedLoginAttempts: 0, lockUntil: next.lockUntil } }
        : { $set: { failedLoginAttempts: next.failedLoginAttempts }, $unset: { lockUntil: '' } }
    );
    if (next.lockUntil) logger.warn({ userId: user._id }, 'Account locked after repeated failed logins');
    throw AppError.unauthorized('Invalid email or password');
  }

  if (!user.isActive) {
    throw AppError.forbidden('Account is deactivated. Contact support.');
  }

  // Generate tokens
  const tokens = generateTokens(user);

  // Save (hashed) refresh token and update last login
  user.refreshToken = hashToken(tokens.refreshToken);
  user.lastLoginAt = new Date();
  user.failedLoginAttempts = 0;
  user.lockUntil = undefined;
  await user.save();

  logger.info({ userId: user._id }, 'User logged in');

  return { tokens, user: user.toPublicJSON() };
}

/**
 * Refresh the token pair using a valid refresh token.
 * Implements token rotation: old refresh token is replaced.
 */
export async function refreshTokens(
  token: string
): Promise<{ tokens: TokenPair; user: PublicUser }> {
  // Verify the refresh token
  let payload;
  try {
    payload = verifyRefreshToken(token);
  } catch {
    throw AppError.unauthorized('Invalid or expired refresh token');
  }

  // Find user and check stored refresh token matches
  const user = await User.findById(payload.userId).select('+refreshToken');
  if (!user || !sameHash(user.refreshToken, hashToken(token))) {
    // Potential token reuse attack — clear all tokens
    if (user) {
      user.refreshToken = undefined;
      await user.save();
      logger.warn({ userId: user._id }, '⚠️ Refresh token reuse detected — tokens cleared');
    }
    throw AppError.unauthorized('Invalid refresh token — please log in again');
  }

  if (!user.isActive) {
    throw AppError.forbidden('Account is deactivated');
  }

  // Rotate tokens
  const newTokens = generateTokens(user);
  user.refreshToken = hashToken(newTokens.refreshToken);
  await user.save();

  return { tokens: newTokens, user: user.toPublicJSON() };
}

/**
 * Log out by clearing the user's refresh token.
 */
export async function logout(userId: string): Promise<void> {
  await User.findByIdAndUpdate(userId, { $unset: { refreshToken: 1 } });
  // Refresh tokens are single-slot, so this signs the user out everywhere: end access tokens too
  revokeUserSessions(userId);
  logger.info({ userId }, 'User logged out');
}

/**
 * Get the authenticated user's public profile.
 */
export async function getMe(userId: string): Promise<PublicUser> {
  const user = await User.findById(userId);
  if (!user) {
    throw AppError.notFound('User not found');
  }
  return user.toPublicJSON();
}

/**
 * Verify a user's email address using the token sent during registration.
 */
export async function verifyEmail(token: string): Promise<void> {
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    emailVerificationToken: hashedToken,
    emailVerificationExpires: { $gt: new Date() },
  }).select('+emailVerificationToken +emailVerificationExpires');

  if (!user) {
    throw AppError.badRequest('Invalid or expired verification token');
  }

  user.isEmailVerified = true;
  user.emailVerificationToken = undefined;
  user.emailVerificationExpires = undefined;
  await user.save();

  logger.info({ userId: user._id }, 'Email verified');
}

/**
 * Initiate password reset by generating a reset token and sending email.
 */
export async function forgotPassword(email: string): Promise<void> {
  const user = await User.findOne({ email: email.toLowerCase(), isActive: true });

  // Don't reveal whether the email exists — always return success
  if (!user) {
    logger.info('Password reset requested for an unknown or inactive account');
    return;
  }

  // Generate reset token
  const resetToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

  user.passwordResetToken = hashedToken;
  user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
  await user.save();

  // Send the email in the background and never let a delivery problem change the response.
  // Waiting for it (or failing only for real accounts) would let anyone tell which emails are
  // registered by timing the request or by seeing an error.
  void (async () => {
    try {
      await sendPasswordResetEmail(user, resetToken);
      logger.info({ userId: user._id }, 'Password reset email sent');
    } catch (err) {
      // Clear the token so an undeliverable link is not left valid
      await User.updateOne(
        { _id: user._id },
        { $unset: { passwordResetToken: '', passwordResetExpires: '' } }
      ).catch(() => undefined);
      logger.error({ err, userId: user._id }, 'Failed to send password reset email');
    }
  })();
}

/**
 * Reset password using the token from the reset email.
 * Clears all refresh tokens to force re-login on all devices.
 */
export async function resetPassword(
  token: string,
  newPassword: string
): Promise<void> {
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: new Date() },
  }).select('+passwordResetToken +passwordResetExpires +refreshToken +failedLoginAttempts +lockUntil');

  if (!user || !user.isActive) {
    throw AppError.badRequest('Invalid or expired reset token');
  }

  // Hash new password and save
  user.password = await hashPassword(newPassword);
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  user.refreshToken = undefined; // force re-login everywhere
  // The lockout message tells people to reset their password, so a reset must also lift the lock
  user.failedLoginAttempts = 0;
  user.lockUntil = undefined;
  await user.save();
  revokeUserSessions(user._id.toString());

  logger.info({ userId: user._id }, 'Password reset successfully');
}

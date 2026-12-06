import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { EmailOtp } from '../models/EmailOtp.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { logger } from '../utils/logger.js';
import { cleanPhone, phoneVariants } from '../utils/phone.js';
import { sendRegistrationOtpEmail } from './email.service.js';

export const OTP_TTL_MS = 10 * 60 * 1000; // a code is valid for 10 minutes
export const OTP_RESEND_COOLDOWN_MS = 60 * 1000; // wait 60 s before asking for another
export const OTP_MAX_ATTEMPTS = 5; // wrong guesses before the code is burned
export const OTP_MAX_SENDS_PER_HOUR = 5;
const SEND_WINDOW_MS = 60 * 60 * 1000;

// A dedicated key derived from the server secret, so the code hash never shares a key with JWT signing
const OTP_HMAC_KEY = crypto.createHash('sha256').update(`otp-hmac:${env.JWT_ACCESS_SECRET}`).digest();

/** Keyed hash so a leaked database row can't be turned back into a code. */
export function hashOtp(email: string, code: string): string {
  return crypto.createHmac('sha256', OTP_HMAC_KEY).update(`register:${email}:${code}`).digest('hex');
}

/** Cryptographically random 6-digit code (leading zeros kept). */
export function generateOtp(): string {
  return crypto.randomInt(0, 1_000_000).toString().padStart(6, '0');
}

/**
 * Email a fresh verification code to someone who is about to register.
 * Refuses if the email or phone already belongs to an account, so the user finds out now,
 * not after typing the code.
 */
export async function sendRegistrationOtp(emailRaw: string, phoneRaw: string): Promise<{ cooldownSeconds: number; expiresInMinutes: number }> {
  const email = emailRaw.trim().toLowerCase();

  if (await User.findOne({ email })) {
    throw AppError.conflict('An account with this email already exists');
  }
  if (phoneRaw && (await User.findOne({ phone: { $in: phoneVariants(cleanPhone(phoneRaw)) } }))) {
    throw AppError.conflict('An account with this phone number already exists');
  }

  const now = new Date();
  const existing = await EmailOtp.findOne({ email, purpose: 'register' });

  let sendCount = 1;
  let sendWindowStart = now;
  if (existing) {
    const sinceLast = now.getTime() - existing.lastSentAt.getTime();
    if (sinceLast < OTP_RESEND_COOLDOWN_MS) {
      const wait = Math.ceil((OTP_RESEND_COOLDOWN_MS - sinceLast) / 1000);
      throw AppError.tooManyRequests(`Please wait ${wait} seconds before requesting another code`);
    }
    if (now.getTime() - existing.sendWindowStart.getTime() < SEND_WINDOW_MS) {
      if (existing.sendCount >= OTP_MAX_SENDS_PER_HOUR) {
        throw AppError.tooManyRequests('Too many codes requested for this email. Please try again in an hour.');
      }
      sendCount = existing.sendCount + 1;
      sendWindowStart = existing.sendWindowStart;
    }
  }

  const code = generateOtp();
  await EmailOtp.findOneAndUpdate(
    { email, purpose: 'register' },
    {
      email,
      purpose: 'register',
      codeHash: hashOtp(email, code),
      expiresAt: new Date(now.getTime() + OTP_TTL_MS),
      attempts: 0,
      lastSentAt: now,
      sendCount,
      sendWindowStart,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  try {
    await sendRegistrationOtpEmail(email, code);
  } catch (err) {
    logger.error({ err, email }, 'Failed to send registration OTP email');
    // Let them retry straight away instead of waiting out the cooldown for a code that never left
    await EmailOtp.deleteOne({ email, purpose: 'register' });
    throw AppError.internal('We could not send the verification code. Please try again in a moment.');
  }

  if (env.NODE_ENV !== 'production') {
    logger.info({ email, code }, '🔑 [DEV] Registration OTP');
  }

  return { cooldownSeconds: OTP_RESEND_COOLDOWN_MS / 1000, expiresInMinutes: OTP_TTL_MS / 60000 };
}

/**
 * Check a code against the one we emailed. A correct code is consumed (single use).
 * Throws AppError.badRequest for missing, expired, wrong or over-guessed codes.
 */
export async function verifyRegistrationOtp(emailRaw: string, code: string | undefined): Promise<void> {
  const email = emailRaw.trim().toLowerCase();

  if (!code) {
    throw AppError.badRequest('Email verification code is required');
  }

  const record = await EmailOtp.findOne({ email, purpose: 'register' });
  if (!record || record.expiresAt.getTime() < Date.now()) {
    throw AppError.badRequest('This code has expired. Please request a new one.');
  }

  // Count this guess BEFORE looking at it, in one atomic step that also enforces the limit.
  // (Checking the counter first and incrementing later lets a burst of parallel requests all see
  // "0 attempts" and brute-force a 6-digit code.)
  const counted = await EmailOtp.findOneAndUpdate(
    { _id: record._id, attempts: { $lt: OTP_MAX_ATTEMPTS } },
    { $inc: { attempts: 1 } },
    { new: true }
  );
  if (!counted) {
    await EmailOtp.deleteOne({ _id: record._id });
    throw AppError.badRequest('Too many incorrect attempts. Please request a new code.');
  }

  const expected = Buffer.from(record.codeHash, 'hex');
  const given = Buffer.from(hashOtp(email, code.trim()), 'hex');
  const ok = expected.length === given.length && crypto.timingSafeEqual(expected, given);

  if (!ok) {
    const left = Math.max(0, OTP_MAX_ATTEMPTS - counted.attempts);
    if (left === 0) {
      await EmailOtp.deleteOne({ _id: record._id });
      throw AppError.badRequest('Too many incorrect attempts. Please request a new code.');
    }
    throw AppError.badRequest(`Incorrect code. ${left} attempt${left === 1 ? '' : 's'} left.`);
  }

  // Burn it atomically so the same code can't create two accounts
  const burned = await EmailOtp.findOneAndDelete({ _id: record._id });
  if (!burned) {
    throw AppError.badRequest('This code has already been used. Please request a new one.');
  }
}

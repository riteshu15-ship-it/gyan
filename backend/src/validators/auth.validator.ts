import { z } from 'zod';
import { cleanPhone, isIndianMobile } from '../utils/phone.js';

/**
 * Strong password regex: at least one uppercase, one lowercase, one digit, one special char.
 */
// Any symbol counts as the special character (the sign-up form accepts any non-alphanumeric one)
const strongPasswordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,128}$/;

/**
 * Indian phone format: optional +91, then 10 digits starting with 6-9.
 */
const indianPhoneRegex = /^(\+91)?[6-9]\d{9}$/;

/** A phone field that tolerates spaces, dashes and country-code forms, then validates the cleaned number. */
const phoneField = (message: string) =>
  z.preprocess((v) => (typeof v === 'string' ? cleanPhone(v) : v), z.string().regex(indianPhoneRegex, message));

/**
 * Helper: calculate age from a date of birth string or Date object.
 */
export function calculateAge(dob: string | Date): number {
  const birthDate = typeof dob === 'string' ? new Date(dob) : dob;
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
}

// ─── Register ─────────────────────────────────────────────────
export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(100, 'Name must be at most 100 characters'),
    email: z.string().trim().email('Invalid email address').toLowerCase(),
    phone: phoneField('Enter a valid 10-digit Indian mobile number'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(
        strongPasswordRegex,
        'Password must include uppercase, lowercase, number, and special character'
      ),
    confirmPassword: z.string(),
    dateOfBirth: z
      .string()
      .refine((val) => !isNaN(Date.parse(val)), 'Invalid date format')
      .refine(
        (val) => new Date(val) < new Date(),
        'Date of birth must be in the past'
      ),
    educationLevel: z.string().min(1, 'Education level is required'),
    institution: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    country: z.string().default('India'),
    guardianName: z.string().optional(),
    guardianPhone: z.preprocess(
      (v) => (typeof v === 'string' ? (v.trim() === '' ? undefined : cleanPhone(v)) : v),
      z.string().regex(indianPhoneRegex, 'Enter a valid 10-digit guardian mobile number').optional()
    ),
    guardianEmail: z.string().email('Invalid guardian email').optional(),
    guardianConsent: z.boolean().optional(),
    // 6-digit email code from POST /auth/register/send-otp (enforced in authService.register)
    otp: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code').optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })
  .superRefine((data, ctx) => {
    const age = calculateAge(data.dateOfBirth);
    const isMinor = age < 18;

    if (isMinor) {
      if (!data.guardianName || data.guardianName.trim().length === 0) {
        ctx.addIssue({
          code: 'custom',
          message: 'Guardian name is required for users under 18',
          path: ['guardianName'],
        });
      }
      if (!data.guardianPhone) {
        ctx.addIssue({
          code: 'custom',
          message: 'Guardian phone is required for users under 18',
          path: ['guardianPhone'],
        });
      }
      if (!data.guardianEmail) {
        ctx.addIssue({
          code: 'custom',
          message: 'Guardian email is required for users under 18',
          path: ['guardianEmail'],
        });
      }
      if (data.guardianConsent !== true) {
        ctx.addIssue({
          code: 'custom',
          message: 'Guardian consent is required for users under 18',
          path: ['guardianConsent'],
        });
      }
    }
  });

export type RegisterInput = z.infer<typeof registerSchema>;

// ─── Send registration OTP ────────────────────────────────────
export const sendOtpSchema = z.object({
  email: z.string().trim().email('Invalid email address').toLowerCase(),
  phone: phoneField('Enter a valid 10-digit Indian mobile number'),
});

export type SendOtpInput = z.infer<typeof sendOtpSchema>;

// ─── Login ────────────────────────────────────────────────────
export const loginSchema = z.object({
  identifier: z
    .string()
    .min(1, 'Email or phone is required')
    .refine(
      (val) => z.string().email().safeParse(val.trim()).success || isIndianMobile(cleanPhone(val)),
      'Enter a valid email or Indian mobile number'
    ),
  password: z.string().min(1, 'Password is required'),
});

export type LoginInput = z.infer<typeof loginSchema>;

// ─── Forgot Password ─────────────────────────────────────────
export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Invalid email address').toLowerCase(),
});

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

// ─── Reset Password ──────────────────────────────────────────
export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, 'Reset token is required'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(
        strongPasswordRegex,
        'Password must include uppercase, lowercase, number, and special character'
      ),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

// ─── Verify Email ─────────────────────────────────────────────
export const verifyEmailSchema = z.object({
  token: z.string().min(1, 'Verification token is required'),
});

export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;

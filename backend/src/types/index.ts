import type { Document, Types } from 'mongoose';

// ─── User Roles ───────────────────────────────────────────────
export type UserRole = 'player' | 'teacher' | 'admin' | 'superAdmin';

// ─── User Interface ───────────────────────────────────────────
export interface IUser extends Document {
  _id: Types.ObjectId;
  name: string;
  email: string;
  phone?: string;
  password: string;
  role: UserRole;
  /** Required for players only; staff accounts (teacher/admin) may omit it */
  dateOfBirth?: Date;
  educationLevel?: string;
  institution?: string;
  city?: string;
  state?: string;
  country: string;
  photo?: string;
  isEmailVerified: boolean;
  emailVerificationToken?: string;
  emailVerificationExpires?: Date;
  passwordResetToken?: string;
  passwordResetExpires?: Date;
  refreshToken?: string;
  guardianName?: string;
  guardianPhone?: string;
  guardianEmail?: string;
  guardianConsentAt?: Date;
  isActive: boolean;
  /** Consecutive wrong passwords since the last good login (login lockout) */
  failedLoginAttempts: number;
  /** While in the future, logins are refused */
  lockUntil?: Date;
  /** Privacy: when true the user never appears by name on public leaderboards */
  hideFromLeaderboards: boolean;
  /** Set when the user deleted their account; PII has been erased */
  deletedAt?: Date;
  /** Who created this account (set when a superAdmin adds a teacher) */
  createdBy?: Types.ObjectId;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;

  /** Virtual: true if user is under 18 */
  isMinor: boolean;

  /** Return user object without sensitive fields */
  toPublicJSON(): PublicUser;
}

// ─── Public User (no secrets) ─────────────────────────────────
export interface PublicUser {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  dateOfBirth?: string;
  educationLevel?: string;
  institution?: string;
  city?: string;
  state?: string;
  country: string;
  photo?: string;
  isEmailVerified: boolean;
  isMinor: boolean;
  guardianName?: string;
  guardianPhone?: string;
  guardianEmail?: string;
  guardianConsentAt?: string;
  isActive: boolean;
  hideFromLeaderboards: boolean;
  lastLoginAt?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Auth ─────────────────────────────────────────────────────
export interface AuthPayload {
  userId: string;
  role: UserRole;
  /** Issued-at / expiry (seconds). Added by jsonwebtoken when a token is verified. */
  iat?: number;
  exp?: number;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

// ─── Pagination ───────────────────────────────────────────────
export interface PaginationQuery {
  page?: number;
  limit?: number;
  sort?: string;
}

// ─── Standard API Response ────────────────────────────────────
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

// ─── Category ─────────────────────────────────────────────────
export interface ICategory extends Document {
  _id: Types.ObjectId;
  name: string;
  description?: string;
  order: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Express Request Augmentation ─────────────────────────────
declare global {
  namespace Express {
    interface Request {
      /** Authenticated user payload — set by auth middleware */
      user?: AuthPayload;
    }
  }
}

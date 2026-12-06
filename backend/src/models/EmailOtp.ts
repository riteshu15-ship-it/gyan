import mongoose, { Schema, type Model } from 'mongoose';

/**
 * One-time code sent to an email address during registration.
 * Only a keyed hash of the code is stored. Documents delete themselves once expired (TTL index).
 */
export interface IEmailOtp {
  email: string;
  purpose: 'register';
  codeHash: string;
  expiresAt: Date;
  /** Wrong guesses so far; the code is burned after too many */
  attempts: number;
  lastSentAt: Date;
  /** Codes sent in the current sending window (limits resend abuse) */
  sendCount: number;
  sendWindowStart: Date;
}

const emailOtpSchema = new Schema<IEmailOtp>(
  {
    email: { type: String, required: true, lowercase: true, trim: true },
    purpose: { type: String, enum: ['register'], default: 'register' },
    codeHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
    lastSentAt: { type: Date, required: true },
    sendCount: { type: Number, default: 1 },
    sendWindowStart: { type: Date, required: true },
  },
  { timestamps: true }
);

emailOtpSchema.index({ email: 1, purpose: 1 }, { unique: true });
// MongoDB removes the document once expiresAt has passed
emailOtpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const EmailOtp: Model<IEmailOtp> =
  (mongoose.models.EmailOtp as Model<IEmailOtp>) || mongoose.model<IEmailOtp>('EmailOtp', emailOtpSchema);

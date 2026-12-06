import { describe, it, expect, beforeAll } from 'vitest';

describe('Registration email OTP', () => {
  let hashOtp: (email: string, code: string) => string;
  let generateOtp: () => string;
  let registerSchema: typeof import('../src/validators/auth.validator.js').registerSchema;
  let sendOtpSchema: typeof import('../src/validators/auth.validator.js').sendOtpSchema;

  beforeAll(async () => {
    ({ hashOtp, generateOtp } = await import('../src/services/otp.service.js'));
    ({ registerSchema, sendOtpSchema } = await import('../src/validators/auth.validator.js'));
  });

  const adult = {
    name: 'Amit Patel',
    email: 'amit.patel@example.com',
    phone: '9876543210',
    password: 'Password@123',
    confirmPassword: 'Password@123',
    dateOfBirth: '1995-05-15',
    educationLevel: 'Undergraduate',
    institution: 'Mumbai University',
    city: 'Mumbai',
    state: 'Maharashtra',
    country: 'India',
  };

  it('generates 6-digit numeric codes', () => {
    for (let i = 0; i < 200; i++) expect(generateOtp()).toMatch(/^\d{6}$/);
  });

  it('hashes deterministically per email + code, and differs when either changes', () => {
    const h = hashOtp('a@b.com', '123456');
    expect(h).toBe(hashOtp('a@b.com', '123456'));
    expect(h).not.toBe(hashOtp('a@b.com', '123457'));
    expect(h).not.toBe(hashOtp('c@b.com', '123456'));
    expect(h).not.toContain('123456');
  });

  it('accepts a 6-digit otp on the register schema and rejects malformed ones', () => {
    expect(registerSchema.safeParse({ ...adult, otp: '042913' }).success).toBe(true);
    expect(registerSchema.safeParse({ ...adult, otp: '12345' }).success).toBe(false);
    expect(registerSchema.safeParse({ ...adult, otp: 'abcdef' }).success).toBe(false);
  });

  it('send-otp schema normalises email/phone and rejects bad input', () => {
    const ok = sendOtpSchema.safeParse({ email: ' Amit@Example.com ', phone: '+91 98765 43210' });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.email).toBe('amit@example.com');
      expect(ok.data.phone).toBe('+919876543210');
    }
    expect(sendOtpSchema.safeParse({ email: 'nope', phone: '9876543210' }).success).toBe(false);
    expect(sendOtpSchema.safeParse({ email: 'a@b.com', phone: '12345' }).success).toBe(false);
  });
});

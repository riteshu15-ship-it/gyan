import { describe, it, expect } from 'vitest';
import { registerSchema, loginSchema } from '../src/validators/auth.validator.js';
import { cleanPhone, isIndianMobile, phoneVariants } from '../src/utils/phone.js';

const adult = {
  name: 'Aman Gupta',
  email: 'aman@example.com',
  phone: '9876543210',
  password: 'Str0ng!Pass',
  confirmPassword: 'Str0ng!Pass',
  dateOfBirth: '2003-05-14',
  educationLevel: 'Undergraduate',
  institution: 'Sn college, mumbai university',
  city: 'Mumbai',
  state: 'Maharashtra',
  country: 'India',
};

describe('phone cleaning', () => {
  it.each([
    ['9876543210', '9876543210'],
    ['98765 43210', '9876543210'],
    ['+91 98765 43210', '+919876543210'],
    ['+91-98765-43210', '+919876543210'],
    ['919876543210', '+919876543210'],
    ['09876543210', '9876543210'],
    ['0091 9876543210', '+919876543210'],
    ['(98765) 43210', '9876543210'],
  ])('cleans %s to %s', (raw, expected) => {
    expect(cleanPhone(raw)).toBe(expected);
    expect(isIndianMobile(expected)).toBe(true);
  });

  it('does not make invalid numbers valid', () => {
    for (const bad of ['12345', '5876543210', '98765432', '98765432101234', 'abcdefghij', '']) {
      expect(isIndianMobile(cleanPhone(bad))).toBe(false);
    }
  });

  it('offers both stored spellings for lookups', () => {
    expect(phoneVariants('+919876543210')).toEqual(['9876543210', '+919876543210']);
    expect(phoneVariants('9876543210')).toEqual(['9876543210', '+919876543210']);
  });
});

describe('registration accepts what the sign-up form accepts', () => {
  it('accepts a normal adult sign-up', () => {
    expect(registerSchema.safeParse(adult).success).toBe(true);
  });

  it.each(['+91 98765 43210', '98765-43210', '919876543210', '09876543210'])('accepts phone typed as %s and stores it cleaned', (phone) => {
    const r = registerSchema.safeParse({ ...adult, phone });
    expect(r.success).toBe(true);
    if (r.success) expect(isIndianMobile(r.data.phone)).toBe(true);
  });

  it.each(['Pass.word1', 'Passw0rd~', 'Pass word1!', 'Passw0rd/', 'Pässw0rd€'])('accepts password %s (any symbol counts as special)', (password) => {
    expect(registerSchema.safeParse({ ...adult, password, confirmPassword: password }).success).toBe(true);
  });

  it.each(['password1!', 'PASSWORD1!', 'Password!!', 'Pass1!', 'Passw0rd'])('still rejects weak password %s', (password) => {
    expect(registerSchema.safeParse({ ...adult, password, confirmPassword: password }).success).toBe(false);
  });

  it('names the failing field so the app can show a useful message', () => {
    const r = registerSchema.safeParse({ ...adult, phone: '12345' });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.error.issues[0].path).toEqual(['phone']);
      expect(r.error.issues[0].message).toContain('10-digit');
    }
  });

  it('cleans a minor’s guardian phone and treats an empty one as missing', () => {
    const minor = { ...adult, dateOfBirth: '2014-01-01', guardianName: 'Parent', guardianEmail: 'p@example.com', guardianConsent: true };
    const ok = registerSchema.safeParse({ ...minor, guardianPhone: '+91 91234 56789' });
    expect(ok.success).toBe(true);
    const missing = registerSchema.safeParse({ ...minor, guardianPhone: '' });
    expect(missing.success).toBe(false);
  });

  it('login accepts a phone typed with spaces or +91, and emails', () => {
    for (const identifier of ['98765 43210', '+91 98765 43210', 'aman@example.com']) {
      expect(loginSchema.safeParse({ identifier, password: 'x' }).success).toBe(true);
    }
    expect(loginSchema.safeParse({ identifier: '12345', password: 'x' }).success).toBe(false);
  });
});

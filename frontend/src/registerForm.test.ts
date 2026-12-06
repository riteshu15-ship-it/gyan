// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { cleanPhone, isIndianMobile } from '@/lib/phone';
import { registerStep1Schema, registerStep3Schema, loginSchema } from '@/lib/validators';
import { apiError } from '@/lib/quiz';

const step1 = { name: 'Aman Gupta', email: 'aman@example.com', phone: '9876543210', password: 'Str0ng!Pass', confirmPassword: 'Str0ng!Pass' };

describe('phone rules match the server', () => {
  it.each([
    ['98765 43210', '9876543210'],
    ['+91 98765-43210', '+919876543210'],
    ['919876543210', '+919876543210'],
    ['09876543210', '9876543210'],
  ])('%s is valid and cleans to %s', (raw, cleaned) => {
    expect(isIndianMobile(raw)).toBe(true);
    expect(cleanPhone(raw)).toBe(cleaned);
    expect(registerStep1Schema.safeParse({ ...step1, phone: raw }).success).toBe(true);
  });

  it('rejects numbers the server would reject, before the user reaches the last step', () => {
    // The old form accepted these (8 to 15 digits, any country) and the server then failed with "Validation failed"
    for (const bad of ['12345678', '5876543210', '4412345678901', '98765']) {
      expect(registerStep1Schema.safeParse({ ...step1, phone: bad }).success).toBe(false);
    }
  });

  it('login accepts email or an Indian mobile in any common format', () => {
    expect(loginSchema.safeParse({ identifier: '+91 98765 43210', password: 'x' }).success).toBe(true);
    expect(loginSchema.safeParse({ identifier: 'aman@example.com', password: 'x' }).success).toBe(true);
    expect(loginSchema.safeParse({ identifier: '12345', password: 'x' }).success).toBe(false);
  });
});

describe('education step', () => {
  it('needs a level and an institution name', () => {
    expect(registerStep3Schema.safeParse({ educationLevel: 'Undergraduate', institution: 'Sn college, mumbai university' }).success).toBe(true);
    expect(registerStep3Schema.safeParse({ educationLevel: 'Undergraduate', institution: '' }).success).toBe(false);
  });
});

describe('apiError', () => {
  const failure = (error: unknown) => ({ response: { data: { error } } });

  it('says which field failed instead of just "Validation failed"', () => {
    const msg = apiError(
      failure({ message: 'Validation failed', details: [{ path: 'phone', message: 'Enter a valid 10-digit Indian mobile number' }] })
    );
    expect(msg).toBe('Phone: Enter a valid 10-digit Indian mobile number');
  });

  it('joins up to three problems and humanises field names', () => {
    const msg = apiError(
      failure({
        message: 'Validation failed',
        details: [
          { path: 'guardianPhone', message: 'a' },
          { path: 'dateOfBirth', message: 'b' },
          { path: 'institution', message: 'c' },
          { path: 'city', message: 'd' },
        ],
      })
    );
    expect(msg).toBe('Guardian phone: a · Date of birth: b · Institution: c');
  });

  it('falls back to the plain message, then to the fallback', () => {
    expect(apiError(failure({ message: 'Email already exists' }))).toBe('Email already exists');
    expect(apiError(new Error('network'), 'Try again')).toBe('Try again');
  });
});

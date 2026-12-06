/**
 * Indian phone numbers, matching the server (backend/src/utils/phone.ts).
 * "98765 43210", "+91 98765-43210", "919876543210" and "09876543210" are all the same number.
 */
const INDIAN_MOBILE = /^(\+91)?[6-9]\d{9}$/;

/** Remove separators and fold common country-code and trunk-prefix forms. Does not validate. */
export function cleanPhone(raw: string): string {
  let p = raw.trim().replace(/[\s\-().]/g, '');
  if (p.startsWith('0091')) p = `+${p.slice(2)}`;
  else if (/^91[6-9]\d{9}$/.test(p)) p = `+${p}`;
  else if (/^0[6-9]\d{9}$/.test(p)) p = p.slice(1);
  return p;
}

export const isIndianMobile = (raw: string): boolean => INDIAN_MOBILE.test(cleanPhone(raw));

export const PHONE_ERROR = 'Enter a valid 10-digit Indian mobile number';

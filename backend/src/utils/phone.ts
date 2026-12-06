/**
 * Indian phone numbers.
 *
 * People type numbers many ways ("98765 43210", "+91 98765-43210", "919876543210", "09876543210").
 * All of those are the same number, so we clean them before validating and before looking them up.
 * Accounts created earlier may be stored with or without "+91"; lookups check both forms,
 * so nobody is locked out and no data migration is needed.
 */
const INDIAN_MOBILE = /^(\+91)?[6-9]\d{9}$/;

/** Remove separators and fold common country-code and trunk-prefix forms. Does not validate. */
export function cleanPhone(raw: string): string {
  let p = raw.trim().replace(/[\s\-().]/g, '');
  if (p.startsWith('0091')) p = `+${p.slice(2)}`;
  else if (/^91[6-9]\d{9}$/.test(p)) p = `+${p}`; // 12 digits starting 91
  else if (/^0[6-9]\d{9}$/.test(p)) p = p.slice(1); // 11 digits with a leading trunk 0
  return p;
}

export function isIndianMobile(cleaned: string): boolean {
  return INDIAN_MOBILE.test(cleaned);
}

/** Both stored spellings of a valid number: "9876543210" and "+919876543210". */
export function phoneVariants(cleaned: string): string[] {
  const bare = cleaned.replace(/^\+91/, '');
  return [bare, `+91${bare}`];
}

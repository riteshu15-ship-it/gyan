/** Escape user text so it can be placed inside a RegExp as a literal string (no regex injection / ReDoS). */
export function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

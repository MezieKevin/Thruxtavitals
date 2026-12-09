/** In-memory dismissals — cleared only on full page refresh. */
const dismissed = new Set<string>();

export function isSessionDismissed(key: string): boolean {
  return dismissed.has(key);
}

export function dismissForSession(key: string): void {
  dismissed.add(key);
}

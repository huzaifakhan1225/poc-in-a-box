interface OTPEntry {
  code: string;
  expiresAt: number;
}

// Module-level store — works for local dev and single-instance deploys.
// For multi-instance production, replace with Redis or a DB table.
const store = new Map<string, OTPEntry>();

export function setOTP(email: string, code: string) {
  store.set(email.toLowerCase(), {
    code,
    expiresAt: Date.now() + 10 * 60 * 1000,
  });
}

export function verifyOTP(email: string, code: string): boolean {
  const entry = store.get(email.toLowerCase());
  if (!entry) return false;
  if (Date.now() > entry.expiresAt) {
    store.delete(email.toLowerCase());
    return false;
  }
  if (entry.code !== code) return false;
  store.delete(email.toLowerCase());
  return true;
}

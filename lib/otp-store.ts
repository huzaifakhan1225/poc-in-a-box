interface OTPEntry {
  code: string;
  expiresAt: number;
}

// Module-level store — works for local dev and single-instance deploys.
// For multi-instance production, replace with Redis or a DB table.
const store = new Map<string, OTPEntry>();

function keyFor(email: string, tenantId = "default") {
  return `${tenantId}:${email.toLowerCase()}`;
}

export function setOTP(email: string, code: string, tenantId?: string) {
  store.set(keyFor(email, tenantId), {
    code,
    expiresAt: Date.now() + 10 * 60 * 1000,
  });
}

export function verifyOTP(email: string, code: string, tenantId?: string): boolean {
  const key = keyFor(email, tenantId);
  const entry = store.get(key);
  if (!entry) return false;
  if (Date.now() > entry.expiresAt) {
    store.delete(key);
    return false;
  }
  if (entry.code !== code) return false;
  store.delete(key);
  return true;
}

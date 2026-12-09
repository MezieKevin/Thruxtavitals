const COOKIE = "thruxta_admin";
const PENDING_COOKIE = "thruxta_admin_2fa";

/** Idle timeout: no activity for this long → sign out. */
export const ADMIN_IDLE_MS = 15 * 60 * 1000;
/** Hard max session lifetime from login, even if active. */
export const ADMIN_MAX_MS = 6 * 60 * 60 * 1000;
const PENDING_MAX_AGE_SEC = 5 * 60;

type SessionPayload = {
  email: string;
  /** Login / issue time (ms). */
  iat: number;
  /** Last activity (ms). */
  lastActive: number;
  /** Hard expiry = iat + ADMIN_MAX_MS. */
  exp: number;
  /** True until first-login password + 2FA setup finish. */
  setupRequired?: boolean;
};

function secret(): string {
  const value = process.env.SESSION_SECRET;
  if (!value) {
    throw new Error("SESSION_SECRET is not set");
  }
  return value;
}

function bytesToBase64Url(bytes: ArrayBuffer): string {
  const bin = String.fromCharCode(...new Uint8Array(bytes));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlEncode(text: string): string {
  const bytes = new TextEncoder().encode(text);
  const bin = String.fromCharCode(...bytes);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlDecode(value: string): string {
  const mod = value.length % 4;
  const padded =
    value.replace(/-/g, "+").replace(/_/g, "/") + (mod === 0 ? "" : "=".repeat(4 - mod));
  const bin = atob(padded);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

async function hmac(payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return bytesToBase64Url(sig);
}

export const ADMIN_COOKIE = COOKIE;
export const ADMIN_PENDING_COOKIE = PENDING_COOKIE;
export const ADMIN_COOKIE_MAX_AGE = Math.floor(ADMIN_MAX_MS / 1000);

function isSessionShape(data: unknown): data is SessionPayload {
  if (!data || typeof data !== "object") return false;
  const row = data as Record<string, unknown>;
  return (
    typeof row.email === "string" &&
    typeof row.iat === "number" &&
    typeof row.lastActive === "number" &&
    typeof row.exp === "number" &&
    (row.setupRequired === undefined || typeof row.setupRequired === "boolean")
  );
}

function parsePayload(raw: string): SessionPayload | null {
  try {
    const data = JSON.parse(base64UrlDecode(raw)) as unknown;
    if (isSessionShape(data)) return data;
    return null;
  } catch {
    return null;
  }
}

export async function signAdminSession(
  email: string,
  options?: { setupRequired?: boolean; now?: number },
): Promise<string> {
  const now = options?.now ?? Date.now();
  const payload = base64UrlEncode(
    JSON.stringify({
      email,
      iat: now,
      lastActive: now,
      exp: now + ADMIN_MAX_MS,
      ...(options?.setupRequired ? { setupRequired: true } : {}),
    } satisfies SessionPayload),
  );
  const sig = await hmac(payload);
  return `${payload}.${sig}`;
}

export function sessionNeedsSetup(session: SessionPayload | null | undefined): boolean {
  return Boolean(session?.setupRequired);
}

/** Refresh lastActive while keeping the original iat/exp (hard max). */
export async function touchAdminSession(
  token: string | undefined | null,
  now = Date.now(),
): Promise<{ session: SessionPayload; token: string } | null> {
  const session = await readAdminSession(token, now);
  if (!session) return null;
  const next: SessionPayload = {
    ...session,
    lastActive: now,
  };
  const payload = base64UrlEncode(JSON.stringify(next));
  const sig = await hmac(payload);
  return { session: next, token: `${payload}.${sig}` };
}

export async function readAdminSession(
  token: string | undefined | null,
  now = Date.now(),
): Promise<SessionPayload | null> {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = await hmac(payload);
  if (expected.length !== sig.length) return null;
  let mismatch = 0;
  for (let i = 0; i < expected.length; i += 1) {
    mismatch |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  }
  if (mismatch !== 0) return null;
  const data = parsePayload(payload);
  if (!data?.email) return null;
  if (data.exp < now) return null;
  if (now - data.lastActive > ADMIN_IDLE_MS) return null;
  return data;
}

export function adminCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ADMIN_COOKIE_MAX_AGE,
  };
}

export async function signAdminPending(email: string): Promise<string> {
  const now = Date.now();
  const payload = base64UrlEncode(
    JSON.stringify({
      email,
      iat: now,
      lastActive: now,
      exp: now + PENDING_MAX_AGE_SEC * 1000,
    } satisfies SessionPayload),
  );
  const sig = await hmac(payload);
  return `${payload}.${sig}`;
}

export async function readAdminPending(token: string | undefined | null): Promise<SessionPayload | null> {
  return readAdminSession(token);
}

export function adminPendingCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: PENDING_MAX_AGE_SEC,
  };
}

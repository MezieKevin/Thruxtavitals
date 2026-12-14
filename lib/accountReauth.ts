import { createHash, createHmac, randomInt, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ADMIN_COOKIE, readAdminSession } from "@/lib/session";

const UNLOCK_COOKIE = "thruxta_admin_acct_ok";
const OTP_TTL_MS = 10 * 60 * 1000;
const UNLOCK_TTL_MS = 15 * 60 * 1000;

export const ACCOUNT_UNLOCK_COOKIE = UNLOCK_COOKIE;

type UnlockPayload = {
  email: string;
  /** Ties unlock to this login; cleared/invalid after logout → login. */
  sessionIat: number;
  iat: number;
  exp: number;
};

function secret(): string {
  const value = process.env.SESSION_SECRET;
  if (!value) throw new Error("SESSION_SECRET is not set");
  return value;
}

function base64UrlEncode(text: string): string {
  return Buffer.from(text, "utf8").toString("base64url");
}

function base64UrlDecode(value: string): string {
  return Buffer.from(value, "base64url").toString("utf8");
}

function signPayload(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

function hashOtp(email: string, code: string): string {
  return createHash("sha256").update(`${email.toLowerCase()}:${code}`).digest("hex");
}

function otpSettingKey(email: string) {
  return `admin_account_otp:${email.toLowerCase()}`;
}

export function generateAccountOtp(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

export async function currentAdminSession() {
  const jar = await cookies();
  const session = await readAdminSession(jar.get(ADMIN_COOKIE)?.value);
  if (!session) return null;
  const admin = await prisma.admin.findUnique({ where: { email: session.email } });
  if (!admin) return null;
  return { admin, session };
}

export async function currentAdminFromSession() {
  const row = await currentAdminSession();
  return row?.admin ?? null;
}

export async function storeAccountOtp(email: string, code: string) {
  const now = Date.now();
  await prisma.appSetting.upsert({
    where: { key: otpSettingKey(email) },
    create: {
      key: otpSettingKey(email),
      value: JSON.stringify({ codeHash: hashOtp(email, code), exp: now + OTP_TTL_MS }),
    },
    update: {
      value: JSON.stringify({ codeHash: hashOtp(email, code), exp: now + OTP_TTL_MS }),
    },
  });
}

export async function verifyAccountOtpCode(email: string, code: string): Promise<boolean> {
  const trimmed = code.replace(/\s/g, "");
  if (!/^\d{6}$/.test(trimmed)) return false;
  const row = await prisma.appSetting.findUnique({ where: { key: otpSettingKey(email) } });
  if (!row?.value) return false;
  let stored: { codeHash?: string; exp?: number };
  try {
    stored = JSON.parse(row.value) as { codeHash?: string; exp?: number };
  } catch {
    return false;
  }
  if (!stored.codeHash || typeof stored.exp !== "number" || stored.exp < Date.now()) {
    return false;
  }
  const expected = Buffer.from(stored.codeHash);
  const actual = Buffer.from(hashOtp(email, trimmed));
  if (expected.length !== actual.length) return false;
  return timingSafeEqual(expected, actual);
}

export async function clearAccountOtp(email: string) {
  await prisma.appSetting.deleteMany({ where: { key: otpSettingKey(email) } });
}

export function signAccountUnlock(email: string, sessionIat: number, now = Date.now()): string {
  const payload = base64UrlEncode(
    JSON.stringify({
      email: email.toLowerCase(),
      sessionIat,
      iat: now,
      exp: now + UNLOCK_TTL_MS,
    } satisfies UnlockPayload),
  );
  return `${payload}.${signPayload(payload)}`;
}

export function readAccountUnlock(
  token: string | undefined | null,
  expectedEmail: string,
  expectedSessionIat: number,
  now = Date.now(),
): UnlockPayload | null {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = signPayload(payload);
  if (expected.length !== sig.length) return null;
  let mismatch = 0;
  for (let i = 0; i < expected.length; i += 1) {
    mismatch |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  }
  if (mismatch !== 0) return null;
  try {
    const data = JSON.parse(base64UrlDecode(payload)) as UnlockPayload;
    if (
      typeof data.email !== "string" ||
      typeof data.sessionIat !== "number" ||
      typeof data.iat !== "number" ||
      typeof data.exp !== "number"
    ) {
      return null;
    }
    if (data.exp < now) return null;
    if (data.email.toLowerCase() !== expectedEmail.toLowerCase()) return null;
    if (data.sessionIat !== expectedSessionIat) return null;
    return data;
  } catch {
    return null;
  }
}

export function accountUnlockCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(UNLOCK_TTL_MS / 1000),
  };
}

export function clearCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  };
}

/** Clear account unlock on logout / fresh login. */
export function clearAccountUnlockOn(response: NextResponse) {
  response.cookies.set(ACCOUNT_UNLOCK_COOKIE, "", clearCookieOptions());
  return response;
}

export async function requireAccountUnlock(): Promise<
  | { ok: true; admin: NonNullable<Awaited<ReturnType<typeof currentAdminFromSession>>> }
  | { ok: false; response: NextResponse }
> {
  const row = await currentAdminSession();
  if (!row) {
    return {
      ok: false,
      response: NextResponse.json({ ok: false, error: "Sign in required" }, { status: 401 }),
    };
  }
  const jar = await cookies();
  const unlock = readAccountUnlock(
    jar.get(UNLOCK_COOKIE)?.value,
    row.admin.email,
    row.session.iat,
  );
  if (!unlock) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          ok: false,
          error: "Verify with authenticator and email code to open Account settings",
          code: "account_reauth_required",
        },
        { status: 403 },
      ),
    };
  }
  return { ok: true, admin: row.admin };
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "••••@••••";
  const visible = local.length <= 2 ? local[0] || "*" : `${local.slice(0, 2)}•••`;
  return `${visible}@${domain}`;
}

import { createHmac, randomBytes, timingSafeEqual } from "crypto";

const CHALLENGE_TTL_MS = 10 * 60 * 1000;

function secret(): string {
  return process.env.TURNSTILE_SECRET_KEY || process.env.SESSION_SECRET || "dev-captcha";
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function captchaConfigured(): boolean {
  return Boolean(process.env.TURNSTILE_SECRET_KEY && process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);
}

export function publicCaptchaSiteKey(): string {
  return process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || "";
}

/** Dev / fallback challenge when Turnstile keys are not set. */
export function issueLocalChallenge(): { token: string; provider: "local" } {
  const nonce = randomBytes(16).toString("hex");
  const exp = Date.now() + CHALLENGE_TTL_MS;
  const payload = `${nonce}.${exp}`;
  return { token: `${payload}.${sign(payload)}`, provider: "local" };
}

function verifyLocalChallenge(token: string): boolean {
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [nonce, expRaw, sig] = parts;
  if (!nonce || !expRaw || !sig) return false;
  const payload = `${nonce}.${expRaw}`;
  const expected = sign(payload);
  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  } catch {
    return false;
  }
  const exp = Number(expRaw);
  if (!Number.isFinite(exp) || exp < Date.now()) return false;
  return true;
}

async function verifyTurnstile(token: string, ip?: string): Promise<boolean> {
  const secretKey = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secretKey) return false;
  const body = new URLSearchParams();
  body.set("secret", secretKey);
  body.set("response", token);
  if (ip && ip !== "local") body.set("remoteip", ip);
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!response.ok) return false;
  const data = (await response.json()) as { success?: boolean };
  return Boolean(data.success);
}

/**
 * Verifies a captchaToken from the client.
 * Uses Cloudflare Turnstile when configured; otherwise a signed local challenge.
 */
export async function verifyCaptcha(
  token: unknown,
  ip?: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (typeof token !== "string" || !token.trim() || token.length > 4000) {
    return { ok: false, error: "Complete the security check" };
  }
  const value = token.trim();
  if (captchaConfigured()) {
    const ok = await verifyTurnstile(value, ip);
    return ok ? { ok: true } : { ok: false, error: "Security check failed. Try again." };
  }
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_LOCAL_CAPTCHA !== "1") {
    return { ok: false, error: "Captcha is not configured" };
  }
  return verifyLocalChallenge(value)
    ? { ok: true }
    : { ok: false, error: "Security check expired. Refresh and try again." };
}

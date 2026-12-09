import { NextResponse } from "next/server";
import { clientIp, rateLimitAsync } from "@/lib/rateLimit";
import { isAllowedOrigin } from "@/lib/siteUrl";

/** Per-IP sliding windows. Tuned tighter than “wide open” defaults for a small shop. */
const LIMITS = {
  /** Wider than the 3-fail password lock so lockout messaging stays specific. */
  login: { limit: 8, windowMs: 15 * 60 * 1000 },
  order: { limit: 5, windowMs: 60 * 60 * 1000 },
  cart: { limit: 40, windowMs: 60 * 1000 },
  email: { limit: 5, windowMs: 10 * 60 * 1000 },
  broadcast: { limit: 3, windowMs: 60 * 60 * 1000 },
  admin: { limit: 45, windowMs: 60 * 1000 },
  helpful: { limit: 20, windowMs: 60 * 60 * 1000 },
  review: { limit: 5, windowMs: 60 * 60 * 1000 },
  captcha: { limit: 30, windowMs: 10 * 60 * 1000 },
} as const;

export type GuardScope = keyof typeof LIMITS;

function tooMany(retryAfterSec: number) {
  return NextResponse.json(
    { ok: false, error: "Too many attempts. Try again shortly." },
    {
      status: 429,
      headers: { "Retry-After": String(retryAfterSec) },
    },
  );
}

/**
 * Blocks cross-site writes.
 * Allowlist comes from SITE_URL / NEXT_PUBLIC_* / ALLOWED_ORIGINS — not the Host header
 * (Host can be spoofed; Origin reflects the browser page that sent the request).
 * Missing Origin is allowed for same-site navigations, curl, and native clients.
 */
export function rejectCrossOrigin(request: Request): NextResponse | null {
  const origin = request.headers.get("origin");
  if (!origin) return null;
  if (!isAllowedOrigin(origin)) {
    return NextResponse.json(
      { ok: false, error: "Cross-origin request blocked" },
      { status: 403 },
    );
  }
  return null;
}

export function rejectOversized(request: Request, maxBytes = 100_000): NextResponse | null {
  const raw = request.headers.get("content-length");
  if (!raw) return null;
  const size = Number(raw);
  if (!Number.isFinite(size) || size > maxBytes) {
    return NextResponse.json({ ok: false, error: "Request is too large" }, { status: 413 });
  }
  return null;
}

/**
 * Origin check, body-size cap, and a per-IP rate limit for writes.
 * Call this at the start of every POST, PATCH, and DELETE handler.
 */
export async function guardWrite(
  request: Request,
  scope: GuardScope,
  extraKey = "",
  maxBytes = 100_000,
): Promise<NextResponse | null> {
  const origin = rejectCrossOrigin(request);
  if (origin) return origin;
  const size = rejectOversized(request, maxBytes);
  if (size) return size;
  const rule = LIMITS[scope];
  const ip = clientIp(request);
  const result = await rateLimitAsync(`${scope}:${ip}:${extraKey}`, rule.limit, rule.windowMs);
  if (!result.ok) return tooMany(result.retryAfterSec);
  return null;
}

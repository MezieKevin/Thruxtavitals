import { compare } from "bcryptjs";
import { NextResponse } from "next/server";
import { getAppSetting } from "@/lib/appSettings";
import { writeAudit } from "@/lib/audit";
import { verifyCaptcha } from "@/lib/captcha";
import { prisma } from "@/lib/db";
import { adminLoginAlertEmail, queueEmailMessage } from "@/lib/mailer";
import {
  clearRateLimit,
  clientIp,
  isRateLimited,
  rateLimitAsync,
} from "@/lib/rateLimit";
import { guardWrite } from "@/lib/requestGuard";
import { adminRequiresSetup } from "@/lib/adminOnboarding";
import { clearAccountUnlockOn } from "@/lib/accountReauth";
import {
  ADMIN_COOKIE,
  ADMIN_PENDING_COOKIE,
  adminCookieOptions,
  adminPendingCookieOptions,
  signAdminPending,
  signAdminSession,
} from "@/lib/session";

/** Used when the email is unknown so the response time matches a real check. */
const DUMMY_PASSWORD_HASH = "$2b$12$DKTAcPmzs5/hiAcon9CLWOYB7nVvM97ICkZroanKjLqy9jOoE48PS";

const FAIL_LIMIT = 3;
const FAIL_WINDOW_MS = 15 * 60 * 1000;
const LOCK_MINUTES = Math.round(FAIL_WINDOW_MS / 60_000);

function failKeys(ip: string, email: string) {
  return {
    ip: `login-fail-ip:${ip}`,
    email: `login-fail-email:${email}`,
    alert: `login-fail-alert:${ip}:${email}`,
  };
}

function lockedResponse(retryAfterSec: number) {
  const minutes = Math.max(1, Math.ceil(retryAfterSec / 60));
  return NextResponse.json(
    {
      ok: false,
      error: `Too many failed sign-in attempts. Try again in about ${minutes} minute${minutes === 1 ? "" : "s"}.`,
    },
    { status: 429, headers: { "Retry-After": String(retryAfterSec) } },
  );
}

async function sendLoginAlert(input: {
  attemptedEmail: string;
  ip: string;
  attemptCount: number;
}) {
  const notifyTo =
    (await getAppSetting("admin_notify_email")) || process.env.ADMIN_EMAIL || "";
  if (!notifyTo.trim()) return;

  const alertGate = await rateLimitAsync(
    failKeys(input.ip, input.attemptedEmail).alert,
    1,
    FAIL_WINDOW_MS,
  );
  if (!alertGate.ok) return;

  try {
    await queueEmailMessage({
      to: notifyTo.trim(),
      kind: "security_alert",
      content: adminLoginAlertEmail({
        attemptedEmail: input.attemptedEmail,
        ip: input.ip,
        when: new Date().toLocaleString("en-NG", {
          dateStyle: "medium",
          timeStyle: "short",
        }),
        attemptCount: input.attemptCount,
        lockMinutes: LOCK_MINUTES,
      }),
    });
  } catch {
    // never block the login response on alert delivery
  }
}

export async function POST(request: Request) {
  const blocked = await guardWrite(request, "login");
  if (blocked) return blocked;

  let body: { email?: unknown; password?: unknown; captchaToken?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const captcha = await verifyCaptcha(body.captchaToken, clientIp(request));
  if (!captcha.ok) {
    return NextResponse.json({ ok: false, error: captcha.error }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password || email.length > 200 || password.length > 200) {
    return NextResponse.json({ ok: false, error: "Email and password are required" }, { status: 400 });
  }

  const ip = clientIp(request);
  const keys = failKeys(ip, email);
  const [ipLock, emailLock] = await Promise.all([
    isRateLimited(keys.ip, FAIL_LIMIT, FAIL_WINDOW_MS),
    isRateLimited(keys.email, FAIL_LIMIT, FAIL_WINDOW_MS),
  ]);
  if (ipLock.locked || emailLock.locked) {
    return lockedResponse(Math.max(ipLock.retryAfterSec, emailLock.retryAfterSec));
  }

  const admin = await prisma.admin.findUnique({ where: { email } });
  const matches = await compare(password, admin?.passwordHash ?? DUMMY_PASSWORD_HASH);
  if (!admin || !matches) {
    const [ipFail, emailFail] = await Promise.all([
      rateLimitAsync(keys.ip, FAIL_LIMIT, FAIL_WINDOW_MS),
      rateLimitAsync(keys.email, FAIL_LIMIT, FAIL_WINDOW_MS),
    ]);
    const attemptCount = Math.max(ipFail.count, emailFail.count);
    await writeAudit({
      actor: email || "unknown",
      action: "admin.login.failed",
      meta: { ip, attemptCount },
      request,
    });

    if (attemptCount >= FAIL_LIMIT) {
      await sendLoginAlert({ attemptedEmail: email, ip, attemptCount });
      return lockedResponse(FAIL_WINDOW_MS / 1000);
    }

    const left = FAIL_LIMIT - attemptCount;
    return NextResponse.json(
      {
        ok: false,
        error: `Those details do not match. ${left} attempt${left === 1 ? "" : "s"} left before lockout.`,
      },
      { status: 401 },
    );
  }

  await Promise.all([clearRateLimit(keys.ip), clearRateLimit(keys.email)]);

  // Authenticator on → ask for the app code on every login (before setup or desk access).
  if (admin.totpEnabled && admin.totpSecret) {
    const pending = await signAdminPending(admin.email);
    const response = NextResponse.json({
      ok: true,
      requires2fa: true,
      requiresSetup: adminRequiresSetup(admin),
    });
    response.cookies.set(ADMIN_PENDING_COOKIE, pending, adminPendingCookieOptions());
    response.cookies.set(ADMIN_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
    clearAccountUnlockOn(response);
    return response;
  }

  if (adminRequiresSetup(admin)) {
    const token = await signAdminSession(admin.email, { setupRequired: true });
    await writeAudit({
      actor: admin.email,
      action: "admin.login.setup_required",
      request,
    });
    const response = NextResponse.json({
      ok: true,
      requiresSetup: true,
      requires2fa: false,
    });
    response.cookies.set(ADMIN_COOKIE, token, adminCookieOptions());
    response.cookies.set(ADMIN_PENDING_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
    clearAccountUnlockOn(response);
    return response;
  }

  // Local-only fallback when 2FA is not enabled.
  const token = await signAdminSession(admin.email);
  await writeAudit({ actor: admin.email, action: "admin.login.success", request });
  const response = NextResponse.json({ ok: true, requires2fa: false, requiresSetup: false });
  response.cookies.set(ADMIN_COOKIE, token, adminCookieOptions());
  response.cookies.set(ADMIN_PENDING_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  clearAccountUnlockOn(response);
  return response;
}

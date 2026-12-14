import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  ACCOUNT_UNLOCK_COOKIE,
  accountUnlockCookieOptions,
  clearAccountOtp,
  clearCookieOptions,
  currentAdminSession,
  generateAccountOtp,
  maskEmail,
  readAccountUnlock,
  signAccountUnlock,
  storeAccountOtp,
  verifyAccountOtpCode,
} from "@/lib/accountReauth";
import { writeAudit } from "@/lib/audit";
import { sendAccountOtp } from "@/lib/mailer";
import { guardWrite } from "@/lib/requestGuard";
import { verifyTotp } from "@/lib/totp";

export async function GET() {
  const row = await currentAdminSession();
  if (!row) {
    return NextResponse.json({ ok: false, error: "Sign in required" }, { status: 401 });
  }

  const { admin, session } = row;
  const jar = await cookies();
  const unlocked = Boolean(
    readAccountUnlock(jar.get(ACCOUNT_UNLOCK_COOKIE)?.value, admin.email, session.iat),
  );
  const totpReady = Boolean(admin.totpEnabled && admin.totpSecret);

  return NextResponse.json({
    ok: true,
    unlocked,
    totpReady,
    emailMasked: maskEmail(admin.email),
  });
}

export async function POST(request: Request) {
  const blocked = await guardWrite(request, "admin");
  if (blocked) return blocked;

  const row = await currentAdminSession();
  if (!row) {
    return NextResponse.json({ ok: false, error: "Sign in required" }, { status: 401 });
  }

  const { admin, session } = row;

  let body: { action?: unknown; totpCode?: unknown; emailCode?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const action = typeof body.action === "string" ? body.action : "";
  const totpReady = Boolean(admin.totpEnabled && admin.totpSecret);

  if (action === "send-otp") {
    if (!totpReady) {
      return NextResponse.json(
        {
          ok: false,
          error: "Turn on two-step verification before opening Account settings",
          totpReady: false,
        },
        { status: 400 },
      );
    }

    const code = generateAccountOtp();
    await storeAccountOtp(admin.email, code);
    const delivered = await sendAccountOtp({ to: admin.email, code, minutes: 10 });
    await writeAudit({
      actor: admin.email,
      action: "admin.account.reauth_otp_sent",
      meta: { channel: delivered.channel },
      request,
    });

    return NextResponse.json({
      ok: true,
      sent: true,
      totpReady: true,
      emailMasked: maskEmail(admin.email),
      channel: delivered.channel,
    });
  }

  if (action === "verify") {
    const totpCode = typeof body.totpCode === "string" ? body.totpCode.trim() : "";
    const emailCode = typeof body.emailCode === "string" ? body.emailCode.trim() : "";

    if (!totpReady) {
      return NextResponse.json(
        {
          ok: false,
          error: "Turn on two-step verification before opening Account settings",
          totpReady: false,
        },
        { status: 400 },
      );
    }

    const totpOk = Boolean(totpCode && verifyTotp(admin.totpSecret, totpCode));
    const emailOk = await verifyAccountOtpCode(admin.email, emailCode);

    if (!totpOk || !emailOk) {
      await writeAudit({
        actor: admin.email,
        action: "admin.account.reauth_failed",
        meta: {
          totpOk,
          emailOk,
        },
        request,
      });
      if (!totpOk && !emailOk) {
        return NextResponse.json(
          { ok: false, error: "Authenticator and email codes are both wrong" },
          { status: 401 },
        );
      }
      if (!totpOk) {
        return NextResponse.json(
          { ok: false, error: "Enter a valid authenticator code" },
          { status: 401 },
        );
      }
      return NextResponse.json(
        { ok: false, error: "Enter the email verification code" },
        { status: 401 },
      );
    }

    await clearAccountOtp(admin.email);
    await writeAudit({
      actor: admin.email,
      action: "admin.account.reauth_success",
      request,
    });

    const response = NextResponse.json({ ok: true, unlocked: true });
    response.cookies.set(
      ACCOUNT_UNLOCK_COOKIE,
      signAccountUnlock(admin.email, session.iat),
      accountUnlockCookieOptions(),
    );
    return response;
  }

  if (action === "lock") {
    const response = NextResponse.json({ ok: true, unlocked: false });
    response.cookies.set(ACCOUNT_UNLOCK_COOKIE, "", clearCookieOptions());
    return response;
  }

  return NextResponse.json({ ok: false, error: "Unknown action" }, { status: 400 });
}

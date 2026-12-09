import { compare, hash } from "bcryptjs";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { adminRequiresSetup } from "@/lib/adminOnboarding";
import { writeAudit } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { guardWrite } from "@/lib/requestGuard";
import {
  ADMIN_COOKIE,
  adminCookieOptions,
  readAdminSession,
  sessionNeedsSetup,
  signAdminSession,
} from "@/lib/session";
import { generateTotpSecret, totpAuthUrl, totpQrImageUrl, verifyTotp } from "@/lib/totp";

async function setupAdmin() {
  const jar = await cookies();
  const session = await readAdminSession(jar.get(ADMIN_COOKIE)?.value);
  if (!session || !sessionNeedsSetup(session)) return null;
  return prisma.admin.findUnique({ where: { email: session.email } });
}

export async function GET() {
  const jar = await cookies();
  const raw = jar.get(ADMIN_COOKIE)?.value;
  const session = await readAdminSession(raw);
  if (!session) {
    return NextResponse.json({ ok: false, error: "Setup session required" }, { status: 401 });
  }

  const admin = await prisma.admin.findUnique({ where: { email: session.email } });
  if (!admin) {
    return NextResponse.json({ ok: false, error: "Setup session required" }, { status: 401 });
  }

  const setupDone = !adminRequiresSetup(admin);
  const response = NextResponse.json({
    ok: true,
    email: admin.email,
    passwordDone: !admin.mustChangePassword,
    totpEnabled: admin.totpEnabled,
    onboardingComplete: setupDone,
  });

  // Stale setup cookie after local unlock / completed onboarding
  if (setupDone && session.setupRequired) {
    const token = await signAdminSession(admin.email);
    response.cookies.set(ADMIN_COOKIE, token, adminCookieOptions());
  }

  return response;
}

/**
 * First-login wizard.
 * action: password | totp-setup | totp-enable
 */
export async function POST(request: Request) {
  const blocked = await guardWrite(request, "admin");
  if (blocked) return blocked;

  const admin = await setupAdmin();
  if (!admin) {
    return NextResponse.json({ ok: false, error: "Setup session required" }, { status: 401 });
  }
  if (!adminRequiresSetup(admin)) {
    return NextResponse.json({ ok: false, error: "Setup already finished" }, { status: 400 });
  }

  let body: {
    action?: unknown;
    currentPassword?: unknown;
    newPassword?: unknown;
    code?: unknown;
    secret?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const action = typeof body.action === "string" ? body.action : "";

  if (action === "password") {
    const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : "";
    const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
    if (!currentPassword || !(await compare(currentPassword, admin.passwordHash))) {
      return NextResponse.json({ ok: false, error: "Current password is wrong" }, { status: 401 });
    }
    if (newPassword.length < 8 || newPassword.length > 200) {
      return NextResponse.json(
        { ok: false, error: "New password must be at least 8 characters" },
        { status: 400 },
      );
    }
    if (await compare(newPassword, admin.passwordHash)) {
      return NextResponse.json(
        { ok: false, error: "Choose a new password, not the default one" },
        { status: 400 },
      );
    }

    const updated = await prisma.admin.update({
      where: { id: admin.id },
      data: {
        passwordHash: await hash(newPassword, 12),
        mustChangePassword: false,
      },
    });
    await writeAudit({
      actor: admin.email,
      action: "admin.setup.password",
      request,
    });

    return NextResponse.json({
      ok: true,
      passwordDone: true,
      totpEnabled: updated.totpEnabled,
    });
  }

  if (action === "totp-setup") {
    if (admin.mustChangePassword) {
      return NextResponse.json(
        { ok: false, error: "Change the default password first" },
        { status: 400 },
      );
    }
    if (admin.totpEnabled) {
      return NextResponse.json({ ok: false, error: "Two-step verification is already on" }, { status: 400 });
    }
    const nextSecret = generateTotpSecret();
    const otpauth = totpAuthUrl(nextSecret, admin.email);
    return NextResponse.json({
      ok: true,
      secret: nextSecret,
      otpauth,
      qrUrl: totpQrImageUrl(otpauth),
    });
  }

  if (action === "totp-enable") {
    if (admin.mustChangePassword) {
      return NextResponse.json(
        { ok: false, error: "Change the default password first" },
        { status: 400 },
      );
    }
    const secret = typeof body.secret === "string" ? body.secret.trim().toUpperCase() : "";
    const code = typeof body.code === "string" ? body.code.trim() : "";
    if (!secret || !verifyTotp(secret, code)) {
      return NextResponse.json(
        { ok: false, error: "Enter the code from your authenticator app" },
        { status: 400 },
      );
    }

    await prisma.admin.update({
      where: { id: admin.id },
      data: {
        totpSecret: secret,
        totpEnabled: true,
        onboardingComplete: true,
        mustChangePassword: false,
      },
    });

    await writeAudit({
      actor: admin.email,
      action: "admin.setup.complete",
      request,
    });

    const token = await signAdminSession(admin.email);
    const response = NextResponse.json({
      ok: true,
      totpEnabled: true,
      onboardingComplete: true,
    });
    response.cookies.set(ADMIN_COOKIE, token, adminCookieOptions());
    return response;
  }

  return NextResponse.json({ ok: false, error: "Unknown action" }, { status: 400 });
}

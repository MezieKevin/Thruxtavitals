import { compare } from "bcryptjs";
import { NextResponse } from "next/server";
import {
  currentAdminFromSession,
  requireAccountUnlock,
} from "@/lib/accountReauth";
import { prisma } from "@/lib/db";
import { guardWrite } from "@/lib/requestGuard";
import { generateTotpSecret, totpAuthUrl, totpQrImageUrl, verifyTotp } from "@/lib/totp";

export async function POST(request: Request) {
  const blocked = await guardWrite(request, "admin");
  if (blocked) return blocked;

  let body: { action?: unknown; code?: unknown; password?: unknown; secret?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const action = typeof body.action === "string" ? body.action : "";
  const code = typeof body.code === "string" ? body.code.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const secret = typeof body.secret === "string" ? body.secret.trim().toUpperCase() : "";

  // setup/enable stay available without Account unlock so admins can turn 2FA on
  // before the dual email+authenticator gate can succeed.
  if (action === "setup" || action === "enable") {
    const admin = await currentAdminFromSession();
    if (!admin) {
      return NextResponse.json({ ok: false, error: "Sign in required" }, { status: 401 });
    }

    if (action === "setup") {
      if (admin.totpEnabled) {
        return NextResponse.json(
          { ok: false, error: "Two-step verification is already on" },
          { status: 400 },
        );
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

    if (!secret || !verifyTotp(secret, code)) {
      return NextResponse.json(
        { ok: false, error: "Enter the code from your authenticator app" },
        { status: 400 },
      );
    }
    await prisma.admin.update({
      where: { id: admin.id },
      data: { totpSecret: secret, totpEnabled: true },
    });
    return NextResponse.json({ ok: true, totpEnabled: true });
  }

  const gate = await requireAccountUnlock();
  if (!gate.ok) return gate.response;
  const { admin } = gate;

  if (action === "disable") {
    if (!(await compare(password, admin.passwordHash))) {
      return NextResponse.json({ ok: false, error: "Current password is wrong" }, { status: 401 });
    }
    if (admin.totpEnabled && admin.totpSecret && !verifyTotp(admin.totpSecret, code)) {
      return NextResponse.json(
        { ok: false, error: "Enter the current authenticator code" },
        { status: 401 },
      );
    }
    await prisma.admin.update({
      where: { id: admin.id },
      data: { totpSecret: "", totpEnabled: false },
    });
    return NextResponse.json({ ok: true, totpEnabled: false });
  }

  return NextResponse.json({ ok: false, error: "Unknown action" }, { status: 400 });
}

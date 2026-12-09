import { compare } from "bcryptjs";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { guardWrite } from "@/lib/requestGuard";
import { ADMIN_COOKIE, readAdminSession } from "@/lib/session";
import { generateTotpSecret, totpAuthUrl, totpQrImageUrl, verifyTotp } from "@/lib/totp";

async function currentAdmin() {
  const jar = await cookies();
  const session = await readAdminSession(jar.get(ADMIN_COOKIE)?.value);
  if (!session) return null;
  return prisma.admin.findUnique({ where: { email: session.email } });
}

export async function POST(request: Request) {
  const blocked = await guardWrite(request, "admin");
  if (blocked) return blocked;

  const admin = await currentAdmin();
  if (!admin) return NextResponse.json({ ok: false, error: "Sign in required" }, { status: 401 });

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

  if (action === "setup") {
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

  if (action === "enable") {
    if (!secret || !verifyTotp(secret, code)) {
      return NextResponse.json({ ok: false, error: "Enter the code from your authenticator app" }, { status: 400 });
    }
    await prisma.admin.update({
      where: { id: admin.id },
      data: { totpSecret: secret, totpEnabled: true },
    });
    return NextResponse.json({ ok: true, totpEnabled: true });
  }

  if (action === "disable") {
    if (!(await compare(password, admin.passwordHash))) {
      return NextResponse.json({ ok: false, error: "Current password is wrong" }, { status: 401 });
    }
    if (admin.totpEnabled && admin.totpSecret && !verifyTotp(admin.totpSecret, code)) {
      return NextResponse.json({ ok: false, error: "Enter the current authenticator code" }, { status: 401 });
    }
    await prisma.admin.update({
      where: { id: admin.id },
      data: { totpSecret: "", totpEnabled: false },
    });
    return NextResponse.json({ ok: true, totpEnabled: false });
  }

  return NextResponse.json({ ok: false, error: "Unknown action" }, { status: 400 });
}

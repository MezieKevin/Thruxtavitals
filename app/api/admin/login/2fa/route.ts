import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { writeAudit } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { guardWrite } from "@/lib/requestGuard";
import { clearAccountUnlockOn } from "@/lib/accountReauth";
import { adminRequiresSetup } from "@/lib/adminOnboarding";
import {
  ADMIN_COOKIE,
  ADMIN_PENDING_COOKIE,
  adminCookieOptions,
  readAdminPending,
  signAdminSession,
} from "@/lib/session";
import { verifyTotp } from "@/lib/totp";

export async function POST(request: Request) {
  const blocked = await guardWrite(request, "login");
  if (blocked) return blocked;

  let body: { code?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const code = typeof body.code === "string" ? body.code.trim() : "";
  if (!code) {
    return NextResponse.json({ ok: false, error: "Enter the 6-digit code" }, { status: 400 });
  }

  const jar = await cookies();
  const pending = await readAdminPending(jar.get(ADMIN_PENDING_COOKIE)?.value);
  if (!pending) {
    return NextResponse.json({ ok: false, error: "Sign in again to continue" }, { status: 401 });
  }

  const admin = await prisma.admin.findUnique({ where: { email: pending.email } });
  if (!admin?.totpEnabled || !admin.totpSecret || !verifyTotp(admin.totpSecret, code)) {
    await writeAudit({
      actor: pending.email,
      action: "admin.login.2fa_failed",
      request,
    });
    return NextResponse.json({ ok: false, error: "That code is not valid" }, { status: 401 });
  }

  const needsSetup = adminRequiresSetup(admin);
  const token = await signAdminSession(admin.email, { setupRequired: needsSetup });
  await writeAudit({ actor: admin.email, action: "admin.login.2fa_success", request });
  const response = NextResponse.json({
    ok: true,
    requiresSetup: needsSetup,
  });
  response.cookies.set(ADMIN_COOKIE, token, adminCookieOptions());
  response.cookies.set(ADMIN_PENDING_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  clearAccountUnlockOn(response);
  return response;
}

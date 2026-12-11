import { compare, hash } from "bcryptjs";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { writeAudit } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { guardWrite } from "@/lib/requestGuard";
import { ADMIN_COOKIE, adminCookieOptions, readAdminSession, signAdminSession } from "@/lib/session";

async function currentAdmin() {
  const jar = await cookies();
  const session = await readAdminSession(jar.get(ADMIN_COOKIE)?.value);
  if (!session) return null;
  return prisma.admin.findUnique({ where: { email: session.email } });
}

export async function GET() {
  const admin = await currentAdmin();
  if (!admin) return NextResponse.json({ ok: false, error: "Sign in required" }, { status: 401 });
  return NextResponse.json({
    ok: true,
    email: admin.email,
    totpEnabled: admin.totpEnabled,
  });
}

export async function PATCH(request: Request) {
  const blocked = await guardWrite(request, "admin");
  if (blocked) return blocked;

  const admin = await currentAdmin();
  if (!admin) return NextResponse.json({ ok: false, error: "Sign in required" }, { status: 401 });

  let body: {
    email?: unknown;
    currentPassword?: unknown;
    newPassword?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : "";
  if (!currentPassword || !(await compare(currentPassword, admin.passwordHash))) {
    return NextResponse.json({ ok: false, error: "Current password is wrong" }, { status: 401 });
  }

  const nextEmail =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : admin.email;
  const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";

  if (!nextEmail || !nextEmail.includes("@") || nextEmail.length > 200) {
    return NextResponse.json({ ok: false, error: "Enter a valid email" }, { status: 400 });
  }
  if (newPassword && (newPassword.length < 8 || newPassword.length > 200)) {
    return NextResponse.json({ ok: false, error: "New password must be at least 8 characters" }, { status: 400 });
  }

  if (nextEmail !== admin.email) {
    const taken = await prisma.admin.findUnique({ where: { email: nextEmail } });
    if (taken) {
      return NextResponse.json({ ok: false, error: "That email is already in use" }, { status: 409 });
    }
  }

  const data: {
    email: string;
    passwordHash?: string;
    mustChangePassword?: boolean;
  } = { email: nextEmail };
  if (newPassword) {
    data.passwordHash = await hash(newPassword, 12);
    data.mustChangePassword = false;
  }

  const emailChanged = nextEmail !== admin.email;
  const updated = await prisma.admin.update({
    where: { id: admin.id },
    data,
  });

  // Keep new-order / security alerts on the same address when login email changes.
  if (emailChanged) {
    await prisma.appSetting.upsert({
      where: { key: "admin_notify_email" },
      create: { key: "admin_notify_email", value: nextEmail },
      update: { value: nextEmail },
    });
  }

  await writeAudit({
    actor: admin.email,
    action: "admin.account.update",
    meta: {
      emailChanged,
      passwordChanged: Boolean(newPassword),
      notifyEmailSynced: emailChanged,
    },
    request,
  });

  const token = await signAdminSession(updated.email);
  const response = NextResponse.json({
    ok: true,
    email: updated.email,
    totpEnabled: updated.totpEnabled,
  });
  response.cookies.set(ADMIN_COOKIE, token, adminCookieOptions());
  return response;
}

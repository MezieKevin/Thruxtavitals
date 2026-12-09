import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { adminRequiresSetup } from "@/lib/adminOnboarding";
import { prisma } from "@/lib/db";
import {
  ADMIN_COOKIE,
  adminCookieOptions,
  readAdminSession,
  signAdminSession,
  touchAdminSession,
} from "@/lib/session";

/**
 * Heartbeat + reconcile: if the cookie still says setupRequired but the admin
 * finished onboarding (e.g. unlocked for local), re-issue a normal session.
 */
export async function POST() {
  const jar = await cookies();
  const raw = jar.get(ADMIN_COOKIE)?.value;
  const session = await readAdminSession(raw);
  if (!session) {
    return NextResponse.json({ ok: false, error: "Sign in required" }, { status: 401 });
  }

  let cookieValue = raw || undefined;
  if (session.setupRequired) {
    const admin = await prisma.admin.findUnique({
      where: { email: session.email },
      select: {
        onboardingComplete: true,
        mustChangePassword: true,
        totpEnabled: true,
      },
    });
    if (admin && !adminRequiresSetup(admin)) {
      cookieValue = await signAdminSession(session.email);
    }
  }

  const touched = await touchAdminSession(cookieValue);
  const response = NextResponse.json({ ok: true });
  if (touched) {
    response.cookies.set(ADMIN_COOKIE, touched.token, adminCookieOptions());
  } else if (cookieValue && cookieValue !== raw) {
    response.cookies.set(ADMIN_COOKIE, cookieValue, adminCookieOptions());
  }
  return response;
}

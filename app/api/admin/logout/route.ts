import { NextResponse } from "next/server";
import { clearAccountUnlockOn } from "@/lib/accountReauth";
import { guardWrite } from "@/lib/requestGuard";
import { ADMIN_COOKIE } from "@/lib/session";

export async function POST(request: Request) {
  const blocked = await guardWrite(request, "admin");
  if (blocked) return blocked;

  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  clearAccountUnlockOn(response);
  return response;
}

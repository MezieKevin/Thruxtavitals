import { NextResponse } from "next/server";
import { optOutByToken } from "@/lib/marketing";
import { guardWrite } from "@/lib/requestGuard";

export async function POST(request: Request) {
  const blocked = await guardWrite(request, "email");
  if (blocked) return blocked;

  let body: { token?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const token = typeof body.token === "string" ? body.token : "";
  const result = await optOutByToken(token);
  if (!result.ok) {
    return NextResponse.json({ ok: false, error: "Invalid unsubscribe link" }, { status: 404 });
  }
  return NextResponse.json({ ok: true, email: result.email });
}

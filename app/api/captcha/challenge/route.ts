import { NextResponse } from "next/server";
import { captchaConfigured, issueLocalChallenge, publicCaptchaSiteKey } from "@/lib/captcha";
import { guardWrite } from "@/lib/requestGuard";

export async function GET(request: Request) {
  const blocked = await guardWrite(request, "captcha");
  if (blocked) return blocked;

  if (captchaConfigured()) {
    return NextResponse.json({
      ok: true,
      provider: "turnstile",
      siteKey: publicCaptchaSiteKey(),
    });
  }

  const local = issueLocalChallenge();
  return NextResponse.json({
    ok: true,
    provider: "local",
    token: local.token,
  });
}

import { NextResponse } from "next/server";
import { convertCart } from "@/lib/cart";
import { verifyCaptcha } from "@/lib/captcha";
import {
  getIdempotentResponse,
  readIdempotencyKey,
  saveIdempotentResponse,
} from "@/lib/idempotency";
import { logError, logFailure } from "@/lib/logError";
import { OrderError, placeOrder } from "@/lib/placeOrder";
import { clientIp, rateLimitAsync } from "@/lib/rateLimit";
import { guardWrite } from "@/lib/requestGuard";

export async function POST(request: Request) {
  const blocked = await guardWrite(request, "order");
  if (blocked) return blocked;

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const idempotencyKey = readIdempotencyKey(request, body);
    if (idempotencyKey) {
      const cached = await getIdempotentResponse(`order:${idempotencyKey}`);
      if (cached) {
        return NextResponse.json(cached.body, { status: cached.status });
      }
    }

    const captcha = await verifyCaptcha(body.captchaToken, clientIp(request));
    if (!captcha.ok) {
      return NextResponse.json({ ok: false, error: captcha.error }, { status: 400 });
    }

    const phone =
      body &&
      typeof body === "object" &&
      "form" in body &&
      body.form &&
      typeof body.form === "object" &&
      "phone" in body.form &&
      typeof body.form.phone === "string"
        ? body.form.phone.replace(/\D/g, "").slice(0, 15)
        : "";
    if (phone) {
      const phoneLimit = await rateLimitAsync(`order-phone:${phone}`, 3, 60 * 60 * 1000);
      if (!phoneLimit.ok) {
        return NextResponse.json(
          { ok: false, error: "Too many attempts. Try again shortly." },
          { status: 429, headers: { "Retry-After": String(phoneLimit.retryAfterSec) } },
        );
      }
    }

    const result = await placeOrder(body);
    await convertCart();
    const payload = { ok: true, ...result };
    if (idempotencyKey) {
      await saveIdempotentResponse(`order:${idempotencyKey}`, 200, payload);
    }
    return NextResponse.json(payload);
  } catch (error) {
    if (error instanceof OrderError) {
      logFailure("order.api", error.message, { status: error.status });
      return NextResponse.json({ ok: false, error: error.message }, { status: error.status });
    }
    if (error instanceof SyntaxError) {
      return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
    }
    const detail = logError("order.api", error);
    return NextResponse.json(
      { ok: false, error: `Could not save the order: ${detail}` },
      { status: 500 },
    );
  }
}

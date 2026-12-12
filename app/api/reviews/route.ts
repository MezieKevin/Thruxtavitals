import { NextResponse } from "next/server";
import { verifyCaptcha } from "@/lib/captcha";
import { prisma } from "@/lib/db";
import { clientIp } from "@/lib/rateLimit";
import { guardWrite } from "@/lib/requestGuard";

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export async function POST(request: Request) {
  const blocked = await guardWrite(request, "review");
  if (blocked) return blocked;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const captcha = await verifyCaptcha(body.captchaToken, clientIp(request));
  if (!captcha.ok) {
    return NextResponse.json({ ok: false, error: captcha.error }, { status: 400 });
  }

  const author = text(body.author).slice(0, 80);
  const reviewBody = text(body.body).slice(0, 2000);
  const productSlug = text(body.productSlug);
  const ratingRaw = typeof body.rating === "number" ? body.rating : Number(body.rating);
  const rating = Math.round(ratingRaw);

  if (!author || author.length < 2) {
    return NextResponse.json({ ok: false, error: "Enter your name" }, { status: 400 });
  }
  if (reviewBody.length < 8) {
    return NextResponse.json({ ok: false, error: "Write a bit more in your review" }, { status: 400 });
  }
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    return NextResponse.json({ ok: false, error: "Choose a star rating" }, { status: 400 });
  }

  const product = productSlug
    ? await prisma.product.findUnique({ where: { slug: productSlug } })
    : null;
  if (!product) {
    return NextResponse.json({ ok: false, error: "Choose a product" }, { status: 400 });
  }

  const review = await prisma.review.create({
    data: {
      id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      author,
      body: reviewBody,
      productSlug: product.slug,
      relativeTime: "Awaiting approval",
      initials: author.slice(0, 1).toUpperCase(),
      rating,
      helpful: 0,
      // Hidden from the storefront until an admin publishes it.
      status: "draft",
    },
  });

  return NextResponse.json({ ok: true, id: review.id, status: review.status });
}

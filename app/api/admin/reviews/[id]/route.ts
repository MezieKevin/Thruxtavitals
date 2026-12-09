import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { guardWrite } from "@/lib/requestGuard";

type Params = { params: Promise<{ id: string }> };

function text(value: unknown): string | undefined {
  return typeof value === "string" ? value.trim() : undefined;
}

export async function PATCH(request: Request, { params }: Params) {
  const blocked = await guardWrite(request, "admin");
  if (blocked) return blocked;
  const { id } = await params;
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const data: {
    author?: string;
    body?: string;
    productSlug?: string;
    relativeTime?: string;
    initials?: string;
    status?: string;
    rating?: number;
  } = {};
  const author = text(body.author);
  const reviewBody = text(body.body);
  const relativeTime = text(body.relativeTime);
  const productSlug = text(body.productSlug);
  const status = text(body.status);
  if (author !== undefined) {
    if (!author) return NextResponse.json({ ok: false, error: "Author is required" }, { status: 400 });
    data.author = author;
    data.initials = author.slice(0, 1).toUpperCase();
  }
  if (reviewBody !== undefined) {
    if (!reviewBody) return NextResponse.json({ ok: false, error: "Review text is required" }, { status: 400 });
    data.body = reviewBody;
  }
  if (relativeTime !== undefined) data.relativeTime = relativeTime || "Just now";
  if (productSlug !== undefined) {
    const product = await prisma.product.findUnique({ where: { slug: productSlug } });
    if (!product) {
      return NextResponse.json({ ok: false, error: "Unknown product" }, { status: 400 });
    }
    data.productSlug = productSlug;
  }
  if (status !== undefined) {
    if (!["published", "pending", "draft"].includes(status)) {
      return NextResponse.json({ ok: false, error: "Unknown status" }, { status: 400 });
    }
    if (status === "published") {
      const published = await prisma.review.count({
        where: { status: "published", NOT: { id } },
      });
      const { MAX_REVIEWS } = await import("@/lib/reviews");
      if (published >= MAX_REVIEWS) {
        return NextResponse.json(
          { ok: false, error: `You can keep up to ${MAX_REVIEWS} live reviews. Remove one first.` },
          { status: 409 },
        );
      }
      data.relativeTime = data.relativeTime || "Just now";
    }
    data.status = status;
  }
  if (body.rating !== undefined) {
    const rating = Math.round(Number(body.rating));
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      return NextResponse.json({ ok: false, error: "Rating must be 1–5" }, { status: 400 });
    }
    data.rating = rating;
  }

  try {
    const review = await prisma.review.update({ where: { id }, data });
    return NextResponse.json({ ok: true, review });
  } catch {
    return NextResponse.json({ ok: false, error: "Review not found" }, { status: 404 });
  }
}

export async function DELETE(request: Request, { params }: Params) {
  const blocked = await guardWrite(request, "admin");
  if (blocked) return blocked;
  const { id } = await params;
  try {
    await prisma.review.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: "Review not found" }, { status: 404 });
  }
}

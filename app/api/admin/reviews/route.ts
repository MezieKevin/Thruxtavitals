import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { guardWrite } from "@/lib/requestGuard";
import { MAX_REVIEWS } from "@/lib/reviews";

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export async function GET() {
  const reviews = await prisma.review.findMany({
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
  });
  return NextResponse.json({ ok: true, reviews });
}

export async function POST(request: Request) {
  const blocked = await guardWrite(request, "admin");
  if (blocked) return blocked;
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const author = text(body.author);
  const bodyText = text(body.body);
  const productSlug = text(body.productSlug);
  const relativeTime = text(body.relativeTime) || "Just now";
  const ratingRaw = typeof body.rating === "number" ? body.rating : Number(body.rating ?? 5);
  const rating = Math.round(ratingRaw);
  const statusRaw = text(body.status) || "published";
  const status = ["published", "pending", "draft"].includes(statusRaw) ? statusRaw : "published";
  const product = productSlug ? await prisma.product.findUnique({ where: { slug: productSlug } }) : null;
  if (!author || !bodyText || !product) {
    return NextResponse.json({ ok: false, error: "Author, review, and product are required" }, { status: 400 });
  }
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    return NextResponse.json({ ok: false, error: "Rating must be 1–5" }, { status: 400 });
  }

  const review = await prisma.$transaction(async (tx) => {
    if (status === "published") {
      const count = await tx.review.count({ where: { status: "published" } });
      if (count >= MAX_REVIEWS) return null;
    }
    return tx.review.create({
      data: {
        id: `r-${Date.now()}`,
        author,
        body: bodyText,
        productSlug,
        relativeTime,
        initials: author.slice(0, 1).toUpperCase(),
        rating,
        helpful: 0,
        status,
      },
    });
  });
  if (!review) {
    return NextResponse.json(
      { ok: false, error: `You can keep up to ${MAX_REVIEWS} reviews. Delete one to add another.` },
      { status: 409 },
    );
  }
  return NextResponse.json({ ok: true, review });
}

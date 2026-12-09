import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { guardWrite } from "@/lib/requestGuard";

type Props = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Props) {
  const blocked = await guardWrite(request, "helpful");
  if (blocked) return blocked;

  const { id } = await params;
  const reviewId = id.trim().slice(0, 64);
  if (!reviewId) {
    return NextResponse.json({ ok: false, error: "Review not found" }, { status: 404 });
  }

  try {
    const existing = await prisma.review.findUnique({
      where: { id: reviewId },
      select: { id: true, status: true, helpful: true },
    });
    if (!existing || existing.status !== "published") {
      return NextResponse.json({ ok: false, error: "Review not found" }, { status: 404 });
    }

    const review = await prisma.review.update({
      where: { id: reviewId },
      data: { helpful: { increment: 1 } },
      select: { id: true, helpful: true },
    });
    return NextResponse.json({ ok: true, id: review.id, helpful: review.helpful });
  } catch {
    return NextResponse.json({ ok: false, error: "Review not found" }, { status: 404 });
  }
}

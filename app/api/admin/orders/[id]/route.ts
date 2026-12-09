import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { logError } from "@/lib/logError";
import { isOrderStatus } from "@/lib/orders";
import { guardWrite } from "@/lib/requestGuard";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: { lines: true, emails: { orderBy: { createdAt: "desc" } } },
  });
  if (!order) {
    return NextResponse.json({ ok: false, error: "Order not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true, order });
}

export async function PATCH(request: Request, { params }: Params) {
  const blocked = await guardWrite(request, "admin");
  if (blocked) return blocked;
  const { id } = await params;
  let body: { status?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }
  const status = typeof body.status === "string" ? body.status : "";
  if (!isOrderStatus(status)) {
    return NextResponse.json({ ok: false, error: "Unknown status" }, { status: 400 });
  }

  try {
    const order = await prisma.$transaction(async (tx) => {
      const current = await tx.order.findUnique({
        where: { id },
        include: { lines: true },
      });
      if (!current) return null;

      if (status === "cancelled" && current.status !== "cancelled") {
        for (const line of current.lines) {
          const product = await tx.product.findUnique({ where: { slug: line.productSlug } });
          if (!product) continue;
          const stockQty = product.stockQty + line.qty;
          await tx.product.update({
            where: { slug: line.productSlug },
            data: {
              stockQty,
              available: stockQty > 0,
            },
          });
        }
      }

      return tx.order.update({
        where: { id },
        data: { status },
        include: { lines: true },
      });
    });

    if (!order) {
      return NextResponse.json({ ok: false, error: "Order not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, order });
  } catch (error) {
    const detail = logError("admin.order.update", error, { orderId: id, status });
    return NextResponse.json(
      { ok: false, error: `Could not update the order: ${detail}` },
      { status: 500 },
    );
  }
}

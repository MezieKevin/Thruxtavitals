import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { adminFollowUpMessage, waMeUrl } from "@/lib/orders";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: { lines: true },
  });
  if (!order) {
    return NextResponse.json({ ok: false, error: "Order not found" }, { status: 404 });
  }

  const products = await prisma.product.findMany({
    where: { slug: { in: order.lines.map((line) => line.productSlug) } },
  });
  const bySlug = new Map(products.map((product) => [product.slug, product]));
  const message = adminFollowUpMessage({
    firstName: order.firstName,
    orderNumber: order.orderNumber,
    status: order.status,
    totalNgn: order.totalNgn,
    lines: order.lines.map((line) => {
      const product = bySlug.get(line.productSlug);
      return {
        name: line.name,
        qty: line.qty,
        available: product?.available ?? true,
        stockNote: product?.stockNote ?? "",
      };
    }),
  });

  return NextResponse.json({
    ok: true,
    url: waMeUrl(order.phone, message),
    message,
  });
}

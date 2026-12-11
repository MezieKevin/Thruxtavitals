import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { logError } from "@/lib/logError";
import { customerStatusEmail, queueEmailMessage } from "@/lib/mailer";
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
    let previousStatus = "";
    const order = await prisma.$transaction(async (tx) => {
      const current = await tx.order.findUnique({
        where: { id },
        include: { lines: true },
      });
      if (!current) return null;
      previousStatus = current.status;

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

    let email:
      | {
          id: string;
          status: string;
          error: string;
        }
      | null = null;

    // Notify the customer whenever status moves (skip if no email on the order).
    if (previousStatus !== status && order.email.trim()) {
      try {
        const content = customerStatusEmail({
          firstName: order.firstName,
          orderNumber: order.orderNumber,
          status: order.status,
          lines: order.lines.map((line) => ({
            name: line.name,
            qty: line.qty,
            lineTotalNgn: line.lineTotalNgn,
          })),
          totalNgn: order.totalNgn,
        });
        const saved = await queueEmailMessage({
          orderId: order.id,
          kind: "order_status",
          to: order.email,
          content,
        });
        if (saved) {
          email = { id: saved.id, status: saved.status, error: saved.error || "" };
        }
      } catch (error) {
        const detail = logError("admin.order.statusEmail", error, {
          orderId: id,
          status,
          to: order.email,
        });
        email = { id: "", status: "failed", error: detail };
      }
    }

    return NextResponse.json({ ok: true, order, email });
  } catch (error) {
    const detail = logError("admin.order.update", error, { orderId: id, status });
    return NextResponse.json(
      { ok: false, error: `Could not update the order: ${detail}` },
      { status: 500 },
    );
  }
}

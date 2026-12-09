import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { logError } from "@/lib/logError";
import { customerOrderEmail, customerStatusEmail, queueEmailMessage } from "@/lib/mailer";
import { guardWrite } from "@/lib/requestGuard";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  const { id } = await params;
  const blocked = await guardWrite(request, "email", id);
  if (blocked) return blocked;

  try {
    const order = await prisma.order.findUnique({
      where: { id },
      include: { lines: true },
    });
    if (!order) {
      return NextResponse.json({ ok: false, error: "Order not found" }, { status: 404 });
    }
    if (!order.email.trim()) {
      return NextResponse.json({ ok: false, error: "This order has no customer email" }, { status: 400 });
    }

    let template: "confirmation" | "status" = "confirmation";
    try {
      const body = await request.json();
      if (body && typeof body === "object" && body.template === "status") {
        template = "status";
      }
    } catch {
      /* empty body is fine */
    }

    const lines = order.lines.map((line) => ({
      name: line.name,
      qty: line.qty,
      lineTotalNgn: line.lineTotalNgn,
    }));

    const content =
      template === "status"
        ? customerStatusEmail({
            firstName: order.firstName,
            orderNumber: order.orderNumber,
            status: order.status,
            lines,
            totalNgn: order.totalNgn,
          })
        : customerOrderEmail({
            firstName: order.firstName,
            orderNumber: order.orderNumber,
            lines,
            totalNgn: order.totalNgn,
            phone: order.phone,
          });

    const saved = await queueEmailMessage({
      orderId: order.id,
      kind: template === "status" ? "order_status" : "order_customer",
      to: order.email,
      content,
    });

    if (saved?.status === "failed") {
      return NextResponse.json(
        {
          ok: false,
          error: saved.error || "Email send failed",
          email: saved,
        },
        { status: 502 },
      );
    }

    return NextResponse.json({ ok: true, email: saved });
  } catch (error) {
    const detail = logError("admin.order.email", error, { orderId: id });
    return NextResponse.json({ ok: false, error: detail }, { status: 500 });
  }
}

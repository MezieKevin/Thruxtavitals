import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isLagosState, paymentTermsCopy } from "@/lib/deliveryPayment";
import { logError } from "@/lib/logError";
import {
  customerOrderEmail,
  customerOutreachEmail,
  customerStatusEmail,
  queueEmailMessage,
} from "@/lib/mailer";
import { guardWrite } from "@/lib/requestGuard";

type Params = { params: Promise<{ id: string }> };
type EmailTemplate = "confirmation" | "status" | "outreach";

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

    let template: EmailTemplate = "outreach";
    let message = "";
    try {
      const body = await request.json();
      if (body && typeof body === "object") {
        if (typeof body.template === "string") {
          if (
            body.template === "status" ||
            body.template === "confirmation" ||
            body.template === "outreach"
          ) {
            template = body.template;
          }
        }
        if (typeof body.message === "string") {
          message = body.message.trim();
        }
      }
    } catch {
      /* empty body defaults to branded outreach */
    }

    if (template === "outreach" && message.length < 8) {
      return NextResponse.json(
        { ok: false, error: "Write a message for the customer (at least a short sentence)." },
        { status: 400 },
      );
    }

    const lines = order.lines.map((line) => ({
      name: line.name,
      qty: line.qty,
      lineTotalNgn: line.lineTotalNgn,
    }));
    const terms = paymentTermsCopy(order.state);

    const content =
      template === "status"
        ? customerStatusEmail({
            firstName: order.firstName,
            orderNumber: order.orderNumber,
            status: order.status,
            lines,
            totalNgn: order.totalNgn,
          })
        : template === "confirmation"
          ? customerOrderEmail({
              firstName: order.firstName,
              orderNumber: order.orderNumber,
              lines,
              totalNgn: order.totalNgn,
              phone: order.phone,
              payOnDelivery: isLagosState(order.state),
              paymentNote: terms.customerNote,
            })
          : customerOutreachEmail({
              firstName: order.firstName,
              orderNumber: order.orderNumber,
              status: order.status,
              lines,
              totalNgn: order.totalNgn,
              message: message.slice(0, 4000),
              paymentNote: terms.customerNote,
            });

    const kind =
      template === "status"
        ? "order_status"
        : template === "confirmation"
          ? "order_customer"
          : "order_outreach";

    const saved = await queueEmailMessage({
      orderId: order.id,
      kind,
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

    return NextResponse.json({ ok: true, email: saved, template });
  } catch (error) {
    const detail = logError("admin.order.email", error, { orderId: id });
    return NextResponse.json({ ok: false, error: detail }, { status: 500 });
  }
}

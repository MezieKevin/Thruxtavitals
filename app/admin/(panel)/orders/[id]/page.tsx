import Link from "next/link";
import { notFound } from "next/navigation";
import { CallConfirmButton } from "@/components/CallConfirmButton";
import { EmailRetryButton } from "@/components/admin/EmailRetryButton";
import { OrderActions } from "@/components/admin/OrderActions";
import { prisma } from "@/lib/db";
import { formatNgn } from "@/lib/orderPricing";
import {
  customerOutreachWhatsAppMessage,
  statusLabel,
  toWaNumber,
  waMeUrl,
} from "@/lib/orders";

type Props = { params: Promise<{ id: string }> };

export default async function AdminOrderPage({ params }: Props) {
  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: { lines: true, emails: { orderBy: { createdAt: "desc" } } },
  });
  if (!order) notFound();

  const products = await prisma.product.findMany({
    where: { slug: { in: order.lines.map((line) => line.productSlug) } },
  });
  const bySlug = new Map(products.map((product) => [product.slug, product]));

  const address = order.shipDifferent && order.altAddress
    ? order.altAddress
    : [order.street, order.busStop, order.town, order.lga, order.state].filter(Boolean).join(", ");

  return (
    <div>
      <Link href="/admin" className="text-sm font-medium underline">
        All orders
      </Link>
      <h1 className="mt-2 text-2xl font-semibold">{order.orderNumber}</h1>
      <p className="mt-1 text-sm text-black/60">
        {statusLabel(order.status)} · {order.createdAt.toLocaleString("en-NG")}
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_0.8fr]">
        <div className="space-y-6">
          <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
            <h2 className="font-semibold">Customer</h2>
            <p className="mt-2 text-sm">
              {order.firstName} {order.lastName}
            </p>
            <p className="text-sm">
              {order.phone ? (
                <CallConfirmButton
                  phone={order.phone}
                  label={order.phone}
                  className="underline underline-offset-2"
                />
              ) : (
                "No phone"
              )}
            </p>
            <p className="text-sm">
              {order.email ? (
                <a className="underline underline-offset-2" href={`mailto:${order.email}`}>
                  {order.email}
                </a>
              ) : (
                "No email"
              )}
            </p>
            {toWaNumber(order.phone) ? (
              <p className="mt-2">
                <a
                  className="text-sm font-semibold underline underline-offset-2"
                  href={waMeUrl(
                    order.phone,
                    customerOutreachWhatsAppMessage({
                      firstName: order.firstName,
                      orderNumber: order.orderNumber,
                      status: order.status,
                    }),
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open in WhatsApp
                </a>
              </p>
            ) : null}
            <p className="mt-2 text-sm text-black/70">{address}</p>
            {order.orderNotes ? (
              <p className="mt-2 text-sm text-black/70">Note: {order.orderNotes}</p>
            ) : null}
          </section>
          <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
            <h2 className="font-semibold">Items</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {order.lines.map((line) => {
                const product = bySlug.get(line.productSlug);
                const stockQty = product?.stockQty ?? 0;
                const inStock = Boolean(product?.available && stockQty > 0);
                return (
                  <li key={line.id} className="flex justify-between gap-4">
                    <span>
                      {line.name} × {line.qty}
                      <span className="mt-0.5 block text-xs text-zinc-500">
                        {inStock ? `${stockQty} left in stock` : "Out of stock"}
                        {product?.stockNote ? ` · ${product.stockNote}` : ""}
                      </span>
                    </span>
                    <span>{formatNgn(line.lineTotalNgn)}</span>
                  </li>
                );
              })}
            </ul>
            <p className="mt-4 border-t border-black/10 pt-3 text-sm font-semibold">
              Total {formatNgn(order.totalNgn)}
            </p>
          </section>
          <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
            <h2 className="font-semibold">Emails</h2>
            {order.emails.length === 0 ? (
              <p className="mt-2 text-sm text-black/60">None yet.</p>
            ) : (
              <ul className="mt-3 space-y-3 text-sm">
                {order.emails.map((email) => (
                  <li key={email.id} className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="font-medium">{email.status}</span> · {email.to}
                      <span className="block text-black/55">{email.subject}</span>
                      {email.error ? (
                        <span className="mt-0.5 block text-xs text-black/45">{email.error}</span>
                      ) : null}
                    </div>
                    <EmailRetryButton emailId={email.id} status={email.status} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
        <OrderActions
          orderId={order.id}
          status={order.status}
          phone={order.phone}
          email={order.email}
          orderNumber={order.orderNumber}
          firstName={order.firstName}
        />
      </div>
    </div>
  );
}

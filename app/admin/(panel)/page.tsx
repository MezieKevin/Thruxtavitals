import Link from "next/link";
import { AbandonedCarts } from "@/components/admin/AbandonedCarts";
import { AdminTableRow } from "@/components/admin/AdminTableRow";
import { OrderRowActions } from "@/components/admin/OrderRowActions";
import { abandonedCarts } from "@/lib/cart";
import { prisma } from "@/lib/db";
import { formatNgn } from "@/lib/orderPricing";

export default async function AdminOrdersPage() {
  const [orders, queuedEmails, carts] = await Promise.all([
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      include: { lines: true },
    }),
    prisma.emailMessage.count({ where: { status: "queued" } }),
    abandonedCarts(),
  ]);

  const openOrders = orders.filter((order) => order.status === "new" || order.status === "confirmed").length;
  const revenue = orders
    .filter((order) => order.status !== "cancelled")
    .reduce((sum, order) => sum + order.totalNgn, 0);

  const stats = [
    { label: "Orders", value: String(orders.length) },
    { label: "Open", value: String(openOrders) },
    { label: "Order value", value: formatNgn(revenue) },
    { label: "Queued emails", value: String(queuedEmails) },
  ];

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Orders</h1>
      <p className="mt-1 text-sm text-zinc-500">Every checkout saved from the shop.</p>

      <dl className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-xl border border-zinc-200 bg-white px-4 py-4 shadow-sm">
            <dt className="text-xs font-semibold uppercase tracking-wide text-zinc-500">{stat.label}</dt>
            <dd className="mt-2 text-2xl font-semibold tracking-tight">{stat.value}</dd>
          </div>
        ))}
      </dl>

      <h2 className="mt-10 text-lg font-semibold">Abandoned carts</h2>
      <AbandonedCarts carts={carts} />

      {orders.length === 0 ? (
        <p className="mt-8 rounded-xl border border-dashed border-zinc-300 bg-white px-4 py-10 text-sm text-zinc-500">
          No orders yet. A new checkout will show up here.
        </p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Order</th>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Total</th>
                <th className="px-4 py-3 font-semibold">When</th>
                <th className="px-4 py-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <AdminTableRow key={order.id} href={`/admin/orders/${order.id}`}>
                  <td className="px-4 py-3">
                    <Link href={`/admin/orders/${order.id}`} className="font-semibold text-zinc-950 underline-offset-2 hover:underline">
                      {order.orderNumber}
                    </Link>
                    <p className="text-xs text-zinc-500">
                      {order.lines.map((line) => `${line.name} × ${line.qty}`).join(", ")}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    {order.firstName} {order.lastName}
                    <p className="text-xs text-zinc-500">{order.phone}</p>
                  </td>
                  <td className="px-4 py-3">{formatNgn(order.totalNgn)}</td>
                  <td className="px-4 py-3 text-zinc-500">{order.createdAt.toLocaleString("en-NG")}</td>
                  <td className="px-4 py-3">
                    <OrderRowActions
                      orderId={order.id}
                      status={order.status}
                      phone={order.phone}
                      email={order.email}
                      orderNumber={order.orderNumber}
                      firstName={order.firstName}
                    />
                  </td>
                </AdminTableRow>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

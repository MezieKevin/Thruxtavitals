import { BroadcastForm } from "@/components/admin/BroadcastForm";
import { broadcastRecipients } from "@/lib/broadcast";
import { prisma } from "@/lib/db";

function kindLabel(kind: string, hasOrder: boolean): string {
  switch (kind) {
    case "order_customer":
      return "Order confirmation";
    case "order_admin":
      return "New order alert";
    case "order_status":
      return "Status update";
    case "cart_remind":
      return "Cart reminder";
    case "broadcast":
      return "Broadcast";
    case "security_alert":
      return "Security alert";
    default:
      return hasOrder ? "Order email" : "Email";
  }
}

function formatWhen(date: Date): string {
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default async function AdminEmailsPage() {
  const [emails, recipients] = await Promise.all([
    prisma.emailMessage.findMany({
      orderBy: { createdAt: "desc" },
      include: { order: { select: { orderNumber: true } } },
      take: 200,
    }),
    broadcastRecipients(),
  ]);

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Emails</h1>
      <p className="mt-1 text-sm text-zinc-500">
        Outbox includes automatic order emails, cart reminders, and broadcasts. Messages stay queued
        until SMTP host, user, and password are set.
      </p>
      <div className="mt-6">
        <BroadcastForm customers={recipients} />
      </div>
      <h2 className="mt-8 text-lg font-semibold">Outbox</h2>
      {emails.length === 0 ? (
        <p className="mt-8 text-sm text-black/60">No emails yet.</p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-black/10 bg-zinc-50 text-xs uppercase tracking-wide text-black/50">
              <tr>
                <th className="px-4 py-3 font-semibold">When</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Type</th>
                <th className="px-4 py-3 font-semibold">To</th>
                <th className="px-4 py-3 font-semibold">Subject</th>
                <th className="px-4 py-3 font-semibold">Order</th>
              </tr>
            </thead>
            <tbody>
              {emails.map((email) => (
                <tr key={email.id} className="border-t border-black/10">
                  <td className="whitespace-nowrap px-4 py-3 text-zinc-600">
                    {formatWhen(email.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    {email.status}
                    {email.error ? (
                      <span className="block text-xs text-black/50">{email.error}</span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">{kindLabel(email.kind, Boolean(email.orderId))}</td>
                  <td className="px-4 py-3">{email.to}</td>
                  <td className="px-4 py-3">{email.subject}</td>
                  <td className="px-4 py-3">{email.order?.orderNumber ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

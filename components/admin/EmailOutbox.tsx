import Link from "next/link";
import { EmailRetryButton } from "@/components/admin/EmailRetryButton";

export type OutboxEmail = {
  id: string;
  createdAt: Date | string;
  status: string;
  error: string;
  kind: string;
  to: string;
  subject: string;
  orderId: string | null;
  order: { orderNumber: string } | null;
};

function kindLabel(kind: string, hasOrder: boolean): string {
  switch (kind) {
    case "order_customer":
      return "Order confirmation";
    case "order_admin":
      return "New order alert";
    case "order_status":
      return "Status update";
    case "order_outreach":
      return "Customer outreach";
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

function formatWhen(date: Date | string): string {
  const value = typeof date === "string" ? new Date(date) : date;
  return value.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function EmailOutbox({ emails }: { emails: OutboxEmail[] }) {
  if (emails.length === 0) {
    return <p className="mt-8 text-sm text-black/60">No emails yet.</p>;
  }

  return (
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
            <th className="px-4 py-3 font-semibold"> </th>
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
              <td className="px-4 py-3">
                {email.orderId && email.order?.orderNumber ? (
                  <Link
                    href={`/admin/orders/${email.orderId}`}
                    className="font-medium underline-offset-2 hover:underline"
                  >
                    {email.order.orderNumber}
                  </Link>
                ) : (
                  "—"
                )}
              </td>
              <td className="px-4 py-3">
                <EmailRetryButton emailId={email.id} status={email.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

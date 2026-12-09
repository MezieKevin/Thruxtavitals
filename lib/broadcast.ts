import { prisma } from "@/lib/db";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type BroadcastRecipient = {
  email: string;
  firstName: string;
};

/** One address per customer, using the name from their latest order. Skips marketing opt-outs. */
export async function broadcastRecipients(): Promise<BroadcastRecipient[]> {
  const [orders, optedOut] = await Promise.all([
    prisma.order.findMany({
      where: { NOT: { email: "" } },
      select: { email: true, firstName: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.marketingOptOut.findMany({ select: { email: true } }),
  ]);
  const blocked = new Set(optedOut.map((row) => row.email));
  const seen = new Set<string>();
  const recipients: BroadcastRecipient[] = [];
  for (const order of orders) {
    const email = order.email.trim().toLowerCase();
    if (!EMAIL_RE.test(email) || seen.has(email) || blocked.has(email)) continue;
    seen.add(email);
    recipients.push({ email, firstName: order.firstName.trim() });
  }
  return recipients;
}

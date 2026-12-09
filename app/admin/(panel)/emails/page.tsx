import { BroadcastForm } from "@/components/admin/BroadcastForm";
import { EmailOutbox } from "@/components/admin/EmailOutbox";
import { broadcastRecipients } from "@/lib/broadcast";
import { prisma } from "@/lib/db";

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
        Outbox includes automatic order emails, cart reminders, and broadcasts. Failed or queued
        messages can be retried once SMTP is set under Account.
      </p>
      <div className="mt-6">
        <BroadcastForm customers={recipients} />
      </div>
      <h2 className="mt-8 text-lg font-semibold">Outbox</h2>
      <EmailOutbox emails={emails} />
    </div>
  );
}

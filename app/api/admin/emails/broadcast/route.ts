import { NextResponse } from "next/server";
import { broadcastRecipients } from "@/lib/broadcast";
import { isMarketingOptedOut, marketingUnsubscribeUrl } from "@/lib/marketing";
import { broadcastEmail, queueEmailMessage } from "@/lib/mailer";
import { guardWrite } from "@/lib/requestGuard";
import { isEmail } from "@/lib/validate";

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export async function POST(request: Request) {
  const blocked = await guardWrite(request, "broadcast");
  if (blocked) return blocked;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const subject = text(body.subject);
  const message = text(body.body);
  const audience = text(body.audience) === "one" ? "one" : "all";
  const to = text(body.to).toLowerCase();

  if (!subject || !message) {
    return NextResponse.json({ ok: false, error: "Subject and message are required" }, { status: 400 });
  }
  if (subject.length > 160) {
    return NextResponse.json({ ok: false, error: "Subject is too long" }, { status: 400 });
  }
  if (message.length > 5000) {
    return NextResponse.json({ ok: false, error: "Message is too long" }, { status: 400 });
  }

  let recipients = audience === "one" ? [] : await broadcastRecipients();

  if (audience === "one") {
    if (!to || !isEmail(to)) {
      return NextResponse.json({ ok: false, error: "Enter a valid email address" }, { status: 400 });
    }
    if (await isMarketingOptedOut(to)) {
      return NextResponse.json(
        { ok: false, error: "That address unsubscribed from marketing emails" },
        { status: 400 },
      );
    }
    const known = (await broadcastRecipients()).find((r) => r.email === to);
    recipients = [{ email: to, firstName: known?.firstName || "there" }];
  } else if (recipients.length === 0) {
    return NextResponse.json({ ok: false, error: "No customer emails yet" }, { status: 400 });
  }

  const counts = { sent: 0, queued: 0, failed: 0, skipped: 0 };
  for (const recipient of recipients) {
    if (await isMarketingOptedOut(recipient.email)) {
      counts.skipped += 1;
      continue;
    }
    const unsubscribeUrl = await marketingUnsubscribeUrl(recipient.email);
    const saved = await queueEmailMessage({
      to: recipient.email,
      kind: "broadcast",
      listUnsubscribeUrl: unsubscribeUrl,
      content: broadcastEmail({
        firstName: recipient.firstName,
        subject,
        message,
        unsubscribeUrl,
      }),
    });
    if (saved?.status === "sent") counts.sent += 1;
    else if (saved?.status === "failed") counts.failed += 1;
    else counts.queued += 1;
  }

  return NextResponse.json({ ok: true, total: recipients.length, ...counts });
}

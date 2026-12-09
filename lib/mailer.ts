import nodemailer from "nodemailer";
import { getAppSetting } from "@/lib/appSettings";
import { prisma } from "@/lib/db";
import type { EmailContent } from "@/lib/emailTemplates";
import { isLocalRuntime, shouldSendOutbound } from "@/lib/runtimeEnv";
import {
  adminLoginAlertEmail,
  broadcastEmail,
  cartReminderEmail,
  customerOrderEmail,
  customerStatusEmail,
  shopOrderEmail,
} from "@/lib/emailTemplates";

type Line = { name: string; qty: number; lineTotalNgn: number };

async function smtpConfig() {
  const host = await getAppSetting("smtp_host");
  const user = await getAppSetting("smtp_user");
  const pass = await getAppSetting("smtp_pass");
  const portRaw = await getAppSetting("smtp_port");
  const from = (await getAppSetting("mail_from")) || user;
  const port = Number(portRaw || 587);
  if (!host || !user || !pass) return null;
  return { host, user, pass, port, from };
}

/** @deprecated Prefer customerOrderEmail from emailTemplates */
export function customerEmailBody(input: {
  firstName: string;
  orderNumber: string;
  lines: Line[];
  totalNgn: number;
}): string {
  return customerOrderEmail(input).text;
}

/** @deprecated Prefer shopOrderEmail from emailTemplates */
export function shopEmailBody(input: {
  orderNumber: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  address: string;
  lines: Line[];
  totalNgn: number;
}): string {
  return shopOrderEmail(input).text;
}

export {
  broadcastEmail,
  cartReminderEmail,
  customerOrderEmail,
  customerStatusEmail,
  shopOrderEmail,
};

export type EmailKind =
  | "order_customer"
  | "order_admin"
  | "order_status"
  | "cart_remind"
  | "broadcast"
  | "security_alert";

export { adminLoginAlertEmail };

export async function queueEmailMessage(input: {
  to: string;
  content: EmailContent;
  orderId?: string;
  kind?: EmailKind;
  listUnsubscribeUrl?: string;
}) {
  const message = await prisma.emailMessage.create({
    data: {
      orderId: input.orderId,
      kind: input.kind || "",
      to: input.to,
      subject: input.content.subject,
      body: input.content.text,
      html: input.content.html,
      listUnsubscribe: input.listUnsubscribeUrl || "",
    },
  });
  await deliverEmail(message.id);
  return prisma.emailMessage.findUnique({ where: { id: message.id } });
}

export async function deliverEmail(id: string): Promise<void> {
  const message = await prisma.emailMessage.findUnique({ where: { id } });
  if (!message) return;
  const smtp = await smtpConfig();
  if (!smtp) {
    await prisma.emailMessage.update({
      where: { id },
      data: { status: "queued", error: "SMTP is not configured" },
    });
    return;
  }

  if (!shouldSendOutbound()) {
    await prisma.emailMessage.update({
      where: { id },
      data: {
        status: "queued",
        error:
          "Held on local — not sent to production SMTP. Set ALLOW_LOCAL_OUTBOUND=1 to send from this machine.",
      },
    });
    return;
  }

  try {
    const transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.port === 465,
      auth: {
        user: smtp.user,
        pass: smtp.pass,
      },
    });
    const headers: Record<string, string> = {};
    if (message.listUnsubscribe) {
      headers["List-Unsubscribe"] = `<${message.listUnsubscribe}>`;
    }
    const subject =
      isLocalRuntime() && !message.subject.startsWith("[LOCAL]")
        ? `[LOCAL] ${message.subject}`
        : message.subject;
    await transporter.sendMail({
      from: smtp.from,
      to: message.to,
      subject,
      text: message.body,
      html: message.html || undefined,
      headers,
    });
    await prisma.emailMessage.update({
      where: { id },
      data: { status: "sent", error: "", sentAt: new Date() },
    });
  } catch (error) {
    const text = error instanceof Error ? error.message : "Send failed";
    await prisma.emailMessage.update({
      where: { id },
      data: { status: "failed", error: text },
    });
  }
}

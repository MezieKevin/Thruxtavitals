import nodemailer from "nodemailer";
import { getAppSetting } from "@/lib/appSettings";
import { prisma } from "@/lib/db";
import type { EmailContent } from "@/lib/emailTemplates";
import { logError, logFailure } from "@/lib/logError";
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
  /** When false, save the row and deliver in the background (order checkout). Default true. */
  waitForDelivery?: boolean;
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
  if (input.waitForDelivery === false) {
    void deliverEmail(message.id).catch((error) => {
      logError("email.deliver.background", error, {
        emailId: message.id,
        kind: input.kind || "",
        to: input.to,
        orderId: input.orderId || "",
      });
    });
    return message;
  }
  await deliverEmail(message.id);
  return prisma.emailMessage.findUnique({ where: { id: message.id } });
}

export type DeliverEmailResult = {
  status: string;
  error: string;
};

export async function deliverEmail(id: string): Promise<DeliverEmailResult> {
  const message = await prisma.emailMessage.findUnique({ where: { id } });
  if (!message) {
    const error = logFailure("email.deliver", "Email message not found", { emailId: id });
    return { status: "failed", error };
  }
  const smtp = await smtpConfig();
  if (!smtp) {
    const error = logFailure(
      "email.deliver",
      "SMTP is not configured (set host, user, and password under Account → Integrations)",
      { emailId: id, kind: message.kind, to: message.to, orderId: message.orderId || "" },
    );
    await prisma.emailMessage.update({
      where: { id },
      data: { status: "queued", error },
    });
    return { status: "queued", error };
  }

  if (!shouldSendOutbound()) {
    const error =
      "Held on local — not sent to production SMTP. Set ALLOW_LOCAL_OUTBOUND=1 to send from this machine.";
    logFailure("email.deliver", error, {
      emailId: id,
      kind: message.kind,
      to: message.to,
      orderId: message.orderId || "",
    });
    await prisma.emailMessage.update({
      where: { id },
      data: { status: "queued", error },
    });
    return { status: "queued", error };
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
      connectionTimeout: 12_000,
      greetingTimeout: 12_000,
      socketTimeout: 20_000,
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
    return { status: "sent", error: "" };
  } catch (error) {
    const text = logError("email.deliver", error, {
      emailId: id,
      kind: message.kind,
      to: message.to,
      from: smtp.from,
      host: smtp.host,
      port: smtp.port,
      orderId: message.orderId || "",
      subject: message.subject,
    });
    await prisma.emailMessage.update({
      where: { id },
      data: { status: "failed", error: text.slice(0, 1000) },
    });
    return { status: "failed", error: text.slice(0, 1000) };
  }
}

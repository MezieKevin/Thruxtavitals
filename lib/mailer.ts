import { lookup as dnsLookup } from "node:dns/promises";
import nodemailer from "nodemailer";
import { getAppSetting } from "@/lib/appSettings";
import { prisma } from "@/lib/db";
import type { EmailContent } from "@/lib/emailTemplates";
import { logError, logFailure } from "@/lib/logError";
import { isLocalRuntime, shouldSendOutbound } from "@/lib/runtimeEnv";
import {
  adminAccountOtpEmail,
  adminLoginAlertEmail,
  broadcastEmail,
  cartReminderEmail,
  customerOrderEmail,
  customerOutreachEmail,
  customerStatusEmail,
  shopOrderEmail,
} from "@/lib/emailTemplates";

type Line = { name: string; qty: number; lineTotalNgn: number };

type SmtpConfig = {
  host: string;
  user: string;
  pass: string;
  port: number;
  from: string;
};

type MailFrom = { email: string; name: string };

async function smtpConfig(): Promise<SmtpConfig | null> {
  const host = await getAppSetting("smtp_host");
  const user = await getAppSetting("smtp_user");
  const pass = await getAppSetting("smtp_pass");
  const portRaw = await getAppSetting("smtp_port");
  const from = (await getAppSetting("mail_from")) || user;
  const port = Number(portRaw || 587);
  if (!host || !user || !pass) return null;
  return { host, user, pass, port, from };
}

function parseMailFrom(raw: string): MailFrom | null {
  const value = raw.trim();
  if (!value) return null;
  const angled = value.match(/^(.+?)\s*<([^>]+)>$/);
  if (angled) {
    const email = angled[2].trim();
    const name = angled[1].trim().replace(/^["']|["']$/g, "");
    if (!email.includes("@")) return null;
    return { email, name: name || "Thruxta Vitals" };
  }
  if (!value.includes("@")) return null;
  return { email: value, name: "Thruxta Vitals" };
}

async function resolveMailFrom(smtp: SmtpConfig | null): Promise<MailFrom | null> {
  const configured = parseMailFrom(await getAppSetting("mail_from"));
  if (configured) return configured;
  if (smtp?.from) return parseMailFrom(smtp.from);
  if (smtp?.user) return parseMailFrom(smtp.user);
  return null;
}

async function sendViaBrevo(input: {
  apiKey: string;
  from: MailFrom;
  to: string;
  subject: string;
  text: string;
  html: string;
  headers: Record<string, string>;
}): Promise<void> {
  const body: Record<string, unknown> = {
    sender: { email: input.from.email, name: input.from.name },
    to: [{ email: input.to }],
    subject: input.subject,
    textContent: input.text,
  };
  if (input.html.trim()) body.htmlContent = input.html;
  if (Object.keys(input.headers).length > 0) body.headers = input.headers;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25_000);
  try {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        "api-key": input.apiKey,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const raw = await response.text();
    if (!response.ok) {
      let detail = raw.slice(0, 500);
      try {
        const parsed = JSON.parse(raw) as { message?: string; code?: string };
        detail = [parsed.code, parsed.message].filter(Boolean).join(" · ") || detail;
      } catch {
        /* keep raw */
      }
      throw new Error(`Brevo ${response.status}: ${detail || response.statusText}`);
    }
  } finally {
    clearTimeout(timer);
  }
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
  customerOutreachEmail,
  customerStatusEmail,
  shopOrderEmail,
};

export type EmailKind =
  | "order_customer"
  | "order_admin"
  | "order_status"
  | "order_outreach"
  | "cart_remind"
  | "broadcast"
  | "security_alert"
  | "account_otp";

export { adminAccountOtpEmail, adminLoginAlertEmail };

const ACCOUNT_OTP_REDACTED_BODY =
  "Account settings verification code was emailed. The code is omitted from this stored copy for security.";
const ACCOUNT_OTP_REDACTED_HTML =
  "<p>Account settings verification code was emailed. The code is omitted from this stored copy for security.</p>";

/**
 * Local: print OTP to the server terminal only (never email / API / outbox).
 * Production: email the code, then scrub plaintext from EmailMessage so the admin outbox cannot leak it.
 */
export async function sendAccountOtp(input: {
  to: string;
  code: string;
  minutes?: number;
}): Promise<{ channel: "terminal" | "email" }> {
  const minutes = input.minutes ?? 10;
  if (isLocalRuntime()) {
    console.info(
      `[thruxta:account-otp] ${input.to} → ${input.code} (expires ~${minutes}m; local terminal only)`,
    );
    return { channel: "terminal" };
  }

  const content = adminAccountOtpEmail({ code: input.code, minutes });
  const message = await prisma.emailMessage.create({
    data: {
      kind: "account_otp",
      to: input.to,
      subject: content.subject,
      body: content.text,
      html: content.html,
    },
  });
  try {
    await deliverEmail(message.id);
  } finally {
    await prisma.emailMessage.update({
      where: { id: message.id },
      data: {
        body: ACCOUNT_OTP_REDACTED_BODY,
        html: ACCOUNT_OTP_REDACTED_HTML,
      },
    });
  }
  return { channel: "email" };
}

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

  const providerRaw = (await getAppSetting("email_provider")).trim().toLowerCase();
  const brevoApiKey = await getAppSetting("brevo_api_key");
  const smtp = await smtpConfig();
  const provider: "brevo" | "zoho" =
    providerRaw === "zoho" || providerRaw === "smtp"
      ? "zoho"
      : providerRaw === "brevo"
        ? "brevo"
        : brevoApiKey
          ? "brevo"
          : "zoho";

  const from = await resolveMailFrom(smtp);

  if (provider === "brevo" && !brevoApiKey) {
    const error = logFailure(
      "email.deliver",
      "Brevo is selected but no API key is set (Account → Integrations)",
      { emailId: id, kind: message.kind, to: message.to, orderId: message.orderId || "" },
    );
    await prisma.emailMessage.update({
      where: { id },
      data: { status: "queued", error },
    });
    return { status: "queued", error };
  }

  if (provider === "zoho" && !smtp) {
    const error = logFailure(
      "email.deliver",
      "Zoho SMTP is selected but host/user/password are missing (Account → Integrations)",
      { emailId: id, kind: message.kind, to: message.to, orderId: message.orderId || "" },
    );
    await prisma.emailMessage.update({
      where: { id },
      data: { status: "queued", error },
    });
    return { status: "queued", error };
  }

  if (!from) {
    const error = logFailure(
      "email.deliver",
      "From address missing (set Mail from under Account → Integrations)",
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
      "Held on local — not sent. Set ALLOW_LOCAL_OUTBOUND=1 to send from this machine.";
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

  const headers: Record<string, string> = {};
  if (message.listUnsubscribe) {
    headers["List-Unsubscribe"] = `<${message.listUnsubscribe}>`;
  }
  const subject =
    isLocalRuntime() && !message.subject.startsWith("[LOCAL]")
      ? `[LOCAL] ${message.subject}`
      : message.subject;

  if (provider === "brevo") {
    try {
      await sendViaBrevo({
        apiKey: brevoApiKey,
        from,
        to: message.to,
        subject,
        text: message.body,
        html: message.html || "",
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
        from: from.email,
        provider: "brevo",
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

  if (!smtp) {
    const error = logFailure("email.deliver", "SMTP is not configured", {
      emailId: id,
      kind: message.kind,
      to: message.to,
    });
    await prisma.emailMessage.update({
      where: { id },
      data: { status: "queued", error },
    });
    return { status: "queued", error };
  }

  const ports = [smtp.port, smtp.port === 465 ? 587 : 465].filter(
    (port, index, all) => Number.isFinite(port) && port > 0 && all.indexOf(port) === index,
  );

  let connectHost = smtp.host;
  try {
    const v4 = await dnsLookup(smtp.host, { family: 4 });
    if (v4?.address) connectHost = v4.address;
  } catch {
    /* keep hostname if IPv4 lookup fails */
  }

  let lastError: unknown = null;
  for (const port of ports) {
    try {
      const transporter = nodemailer.createTransport({
        host: connectHost,
        port,
        secure: port === 465,
        auth: {
          user: smtp.user,
          pass: smtp.pass,
        },
        connectionTimeout: 15_000,
        greetingTimeout: 15_000,
        socketTimeout: 25_000,
        tls: {
          minVersion: "TLSv1.2",
          servername: smtp.host,
        },
      });
      await transporter.sendMail({
        from: `${from.name} <${from.email}>`,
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
      lastError = error;
      logError("email.deliver.attempt", error, {
        emailId: id,
        host: smtp.host,
        connectHost,
        port,
        to: message.to,
      });
    }
  }

  const text = logError("email.deliver", lastError, {
    emailId: id,
    kind: message.kind,
    to: message.to,
    from: from.email,
    host: smtp.host,
    port: smtp.port,
    orderId: message.orderId || "",
    subject: message.subject,
    note: "Prefer Brevo API on Railway — Zoho SMTP often times out from cloud hosts.",
  });
  await prisma.emailMessage.update({
    where: { id },
    data: { status: "failed", error: text.slice(0, 1000) },
  });
  return { status: "failed", error: text.slice(0, 1000) };
}

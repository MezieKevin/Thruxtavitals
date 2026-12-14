import {
  BRAND_EMAIL_LOGO_SRC,
  BRAND_LIME as BRAND_LIME_TOKEN,
  BRAND_NAME,
} from "@/lib/brand";
import { formatNgn } from "@/lib/orderPricing";
import { statusLabel } from "@/lib/orders";
import { siteUrl } from "@/lib/siteUrl";

type Line = { name: string; qty: number; lineTotalNgn: number };

export type EmailContent = {
  subject: string;
  text: string;
  html: string;
};

/** Brand lime used across the site — keep email HTML on this exact hex. */
export const BRAND_LIME = BRAND_LIME_TOKEN;

const COMPANY_BLURB =
  "Thruxta Vitals is a Nigerian wellness brand offering trusted, health supplements to support natural energy, sexual wellness, libido, reproductive health and overall vitality. We are committed to helping Nigerians live healthier, more energetic and fulfilling lives through quality wellness products.";

/** Absolute logo URL for email clients (compact asset — full site logo is too large for Gmail proxy). */
function brandLogoUrl(): string {
  return `${siteUrl()}${BRAND_EMAIL_LOGO_SRC}`;
}

function orderStatusFooter(status: string): string {
  switch (status) {
    case "confirmed":
      return "You’re receiving this because your Thruxta Vitals order was confirmed. We’ll update you again when it’s out for delivery.";
    case "out_for_delivery":
      return "You’re receiving this because your Thruxta Vitals order is out for delivery. Pay on arrival — cash or bank transfer.";
    case "delivered":
      return "You’re receiving this because your Thruxta Vitals order was marked delivered. Thank you for shopping with us.";
    case "cancelled":
      return "You’re receiving this because your Thruxta Vitals order was cancelled. Reply if you need help placing a new one.";
    case "new":
      return "You’re receiving this as an update on your Thruxta Vitals order. We’ll email you again when it’s confirmed, out for delivery, or delivered.";
    default:
      return "You’re receiving this as an update on your Thruxta Vitals order.";
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function linesText(lines: Line[]): string {
  return lines.map((line) => `• ${line.name} × ${line.qty} — ${formatNgn(line.lineTotalNgn)}`).join("\n");
}

function linesHtml(lines: Line[]): string {
  const rows = lines
    .map(
      (line) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #ececec;font-size:14px;color:#111111;">
          ${escapeHtml(line.name)}
          <div style="color:#666666;font-size:12px;margin-top:2px;">Qty ${line.qty}</div>
        </td>
        <td style="padding:10px 0;border-bottom:1px solid #ececec;font-size:14px;color:#111111;text-align:right;white-space:nowrap;">
          ${escapeHtml(formatNgn(line.lineTotalNgn))}
        </td>
      </tr>`,
    )
    .join("");
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:16px 0;">
      ${rows}
    </table>`;
}

function brandShell(input: {
  preheader: string;
  title: string;
  bodyHtml: string;
  footerNote?: string;
  unsubscribeUrl?: string;
}): string {
  const year = new Date().getFullYear();
  const unsubscribe = input.unsubscribeUrl
    ? `<div style="margin-top:10px;">
         <a href="${escapeHtml(input.unsubscribeUrl)}" style="color:#666666;text-decoration:underline;">Unsubscribe from marketing emails</a>
       </div>`
    : "";

  // bgcolor + color-scheme keep Gmail/iOS dark mode from flipping lime→dark and black→white.
  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="color-scheme" content="light only" />
  <meta name="supported-color-schemes" content="light only" />
  <title>${escapeHtml(input.title)}</title>
  <style>
    :root { color-scheme: light only; }
    @media (prefers-color-scheme: dark) {
      .email-header { background-color: ${BRAND_LIME} !important; }
      .email-title { color: #111111 !important; }
      .email-body { background-color: #ffffff !important; color: #111111 !important; }
      .email-footer { background-color: #fafafa !important; color: #666666 !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(input.preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#f4f4f5" style="background:#f4f4f5;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#ffffff" style="max-width:560px;background:#ffffff;border:2px solid #111111;border-radius:16px;overflow:hidden;">
          <tr>
            <td class="email-header" bgcolor="${BRAND_LIME}" style="background:${BRAND_LIME};background-color:${BRAND_LIME};padding:18px 24px;">
              <a href="${escapeHtml(siteUrl())}" style="text-decoration:none;color:#111111;">
                <img
                  src="${escapeHtml(brandLogoUrl())}"
                  alt="${escapeHtml(BRAND_NAME)}"
                  width="160"
                  height="55"
                  style="display:block;width:160px;max-width:70%;height:auto;border:0;outline:none;"
                />
                <div style="font-size:13px;line-height:1.3;color:#111111;font-weight:700;margin-top:8px;">${escapeHtml(BRAND_NAME)}</div>
              </a>
              <div class="email-title" style="margin-top:12px;font-size:22px;line-height:1.25;color:#111111;font-weight:700;">${escapeHtml(input.title)}</div>
            </td>
          </tr>
          <tr>
            <td class="email-body" bgcolor="#ffffff" style="padding:24px;background:#ffffff;color:#111111;font-size:15px;line-height:1.55;font-family:Arial,Helvetica,sans-serif;">
              ${input.bodyHtml}
            </td>
          </tr>
          <tr>
            <td class="email-footer" bgcolor="#fafafa" style="padding:16px 24px 22px;border-top:1px solid #ececec;background:#fafafa;font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#666666;line-height:1.5;">
              ${escapeHtml(input.footerNote || "Pay on delivery · Cash or bank transfer")}
              <div style="margin-top:8px;">© ${year} ${escapeHtml(BRAND_NAME)}</div>
              ${unsubscribe}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function customerOrderEmail(input: {
  firstName: string;
  orderNumber: string;
  lines: Line[];
  totalNgn: number;
  phone?: string;
  payOnDelivery?: boolean;
  paymentNote?: string;
}): EmailContent {
  const payOnDelivery = input.payOnDelivery !== false;
  const paymentNote =
    input.paymentNote ||
    (payOnDelivery
      ? "Payment is collected on delivery (cash or bank transfer)."
      : "We do not accept pay on delivery outside Lagos. Our team will contact you — you may be asked to pay before or when the order is dispatched.");
  const footerNote = payOnDelivery
    ? "You’re receiving this because you placed an order with Thruxta Vitals. We’ll email you again when your order is confirmed, out for delivery, or delivered. Payment is collected on delivery (cash or bank transfer)."
    : "You’re receiving this because you placed an order with Thruxta Vitals. We’ll email you again when your order is confirmed, out for delivery, or delivered. Pay on delivery is not available outside Lagos.";
  const subject = `Order confirmation — ${input.orderNumber} | Thruxta Vitals`;
  const text =
    `Hello ${input.firstName},\n\n` +
    `Thank you for your order with Thruxta Vitals.\n\n` +
    `Order reference: ${input.orderNumber}\n\n` +
    `${linesText(input.lines)}\n` +
    `Total: ${formatNgn(input.totalNgn)}\n\n` +
    `Our customer service team will contact you shortly to confirm your delivery details. ` +
    `${paymentNote}\n\n` +
    `If any of your details need updating, simply reply to this email.\n\n` +
    `${footerNote}\n\n` +
    `Kind regards,\n` +
    `Thruxta Vitals Customer Service`;

  const html = brandShell({
    preheader: `Thank you — order ${input.orderNumber} has been received.`,
    title: "Order received",
    footerNote,
    bodyHtml: `
      <p style="margin:0 0 14px;">Hello ${escapeHtml(input.firstName)},</p>
      <p style="margin:0 0 14px;">Thank you for your order with Thruxta Vitals. We have received <strong>${escapeHtml(input.orderNumber)}</strong>.</p>
      ${linesHtml(input.lines)}
      <p style="margin:0 0 6px;font-size:16px;"><strong>Total ${escapeHtml(formatNgn(input.totalNgn))}</strong></p>
      <p style="margin:0 0 14px;color:#444444;">${escapeHtml(paymentNote)}</p>
      <p style="margin:0 0 14px;color:#444444;">Our customer service team will contact you shortly to confirm your delivery details. You do not need to message us first.</p>
      <p style="margin:0;color:#444444;">If any details need updating, simply reply to this email.</p>
    `,
  });

  return { subject, text, html };
}

export function shopOrderEmail(input: {
  orderNumber: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  address: string;
  lines: Line[];
  totalNgn: number;
  whatsappNote?: string;
  payOnDelivery?: boolean;
  paymentNote?: string;
}): EmailContent {
  const payOnDelivery = input.payOnDelivery !== false;
  const paymentNote =
    input.paymentNote ||
    (payOnDelivery
      ? "Pay on delivery"
      : "Outside Lagos — not pay on delivery; arrange payment with customer");
  const subject = `New order ${input.orderNumber} — Thruxta Vitals`;
  const text =
    `New order received\n\n` +
    `Order reference: ${input.orderNumber}\n\n` +
    `Customer: ${input.firstName} ${input.lastName}\n` +
    `Phone: ${input.phone}\n` +
    `Email: ${input.email || "(none provided)"}\n` +
    `Delivery address: ${input.address}\n\n` +
    `${linesText(input.lines)}\n` +
    `Total: ${formatNgn(input.totalNgn)} (${paymentNote})` +
    (input.whatsappNote ? `\n\n${input.whatsappNote}` : "");

  const html = brandShell({
    preheader: `New order ${input.orderNumber} from ${input.firstName} ${input.lastName}.`,
    title: "New order",
    footerNote: `Internal shop notification · ${paymentNote}`,
    bodyHtml: `
      <p style="margin:0 0 14px;">A new order has been placed on the store.</p>
      <p style="margin:0 0 4px;font-size:13px;color:#666666;text-transform:uppercase;letter-spacing:0.08em;">Order reference</p>
      <p style="margin:0 0 14px;font-size:18px;font-weight:700;">${escapeHtml(input.orderNumber)}</p>
      ${linesHtml(input.lines)}
      <p style="margin:0 0 8px;font-size:16px;"><strong>Total ${escapeHtml(formatNgn(input.totalNgn))}</strong></p>
      <p style="margin:0 0 18px;color:#444444;">${escapeHtml(paymentNote)}</p>
      <p style="margin:0 0 4px;font-size:13px;color:#666666;text-transform:uppercase;letter-spacing:0.08em;">Customer</p>
      <p style="margin:0 0 2px;"><strong>${escapeHtml(`${input.firstName} ${input.lastName}`)}</strong></p>
      <p style="margin:0 0 2px;"><a href="tel:${escapeHtml(input.phone)}" style="color:#111111;">${escapeHtml(input.phone)}</a></p>
      <p style="margin:0 0 2px;">${input.email ? `<a href="mailto:${escapeHtml(input.email)}" style="color:#111111;">${escapeHtml(input.email)}</a>` : "(no email)"}</p>
      <p style="margin:0 0 14px;color:#444444;">${escapeHtml(input.address)}</p>
      ${input.whatsappNote ? `<p style="margin:0;color:#666666;font-size:13px;">${escapeHtml(input.whatsappNote)}</p>` : ""}
    `,
  });

  return { subject, text, html };
}

/** Branded one-to-one outreach from admin → customer (Email action on orders). */
export function customerOutreachEmail(input: {
  firstName: string;
  orderNumber: string;
  status: string;
  lines: Line[];
  totalNgn: number;
  /** Admin-written message body (required for custom outreach). */
  message: string;
  paymentNote?: string;
}): EmailContent {
  const name = input.firstName.trim() || "there";
  const label = statusLabel(input.status);
  const message = input.message.trim();
  const messageHtml = escapeHtml(message).replace(/\n/g, "<br />");
  const footerNote =
    "You’re receiving this because Thruxta Vitals contacted you about your order. Reply to this email if anything needs updating.";
  const subject = `About your order ${input.orderNumber} | Thruxta Vitals`;
  const text =
    `${message}\n\n` +
    `——\n` +
    `Order reference: ${input.orderNumber}\n` +
    `Status: ${label}\n` +
    `${linesText(input.lines)}\n` +
    `Total: ${formatNgn(input.totalNgn)}\n\n` +
    `${footerNote}\n\n` +
    `Kind regards,\n` +
    `Thruxta Vitals Customer Service`;

  const html = brandShell({
    preheader: `Thruxta Vitals here about order ${input.orderNumber}.`,
    title: "Message from Thruxta Vitals",
    footerNote,
    bodyHtml: `
      <p style="margin:0 0 18px;color:#111111;line-height:1.6;">${messageHtml}</p>
      <p style="margin:0 0 4px;font-size:13px;color:#666666;text-transform:uppercase;letter-spacing:0.08em;">Order reference</p>
      <p style="margin:0 0 10px;font-size:18px;font-weight:700;">${escapeHtml(input.orderNumber)}</p>
      <p style="margin:0 0 16px;">
        <span style="display:inline-block;background:${BRAND_LIME};color:#111111;font-weight:700;padding:8px 12px;border-radius:999px;font-size:13px;">
          ${escapeHtml(label)}
        </span>
      </p>
      ${linesHtml(input.lines)}
      <p style="margin:0 0 6px;font-size:16px;"><strong>Total ${escapeHtml(formatNgn(input.totalNgn))}</strong></p>
      <p style="margin:0;color:#666666;font-size:13px;">Hello ${escapeHtml(name)} — reply to this email if anything needs updating.</p>
    `,
  });

  return { subject, text, html };
}

export function customerStatusEmail(input: {
  firstName: string;
  orderNumber: string;
  status: string;
  lines: Line[];
  totalNgn: number;
}): EmailContent {
  const label = statusLabel(input.status);
  const footerNote = orderStatusFooter(input.status);
  const subject = `Order update — ${input.orderNumber} (${label}) | Thruxta Vitals`;
  const text =
    `Hello ${input.firstName},\n\n` +
    `This is an update on your Thruxta Vitals order.\n\n` +
    `Order reference: ${input.orderNumber}\n` +
    `Status: ${label}\n\n` +
    `${linesText(input.lines)}\n` +
    `Total: ${formatNgn(input.totalNgn)}\n\n` +
    `If you have any questions, reply to this email or message us on WhatsApp.\n\n` +
    `${footerNote}\n\n` +
    `Kind regards,\n` +
    `Thruxta Vitals Customer Service`;

  const html = brandShell({
    preheader: `Order ${input.orderNumber} is now ${label}.`,
    title: "Order update",
    footerNote,
    bodyHtml: `
      <p style="margin:0 0 14px;">Hello ${escapeHtml(input.firstName)},</p>
      <p style="margin:0 0 14px;">This is an update on your order <strong>${escapeHtml(input.orderNumber)}</strong>.</p>
      <p style="margin:0 0 16px;">
        <span style="display:inline-block;background:${BRAND_LIME};color:#111111;font-weight:700;padding:8px 12px;border-radius:999px;font-size:13px;">
          ${escapeHtml(label)}
        </span>
      </p>
      ${linesHtml(input.lines)}
      <p style="margin:0 0 14px;font-size:16px;"><strong>Total ${escapeHtml(formatNgn(input.totalNgn))}</strong></p>
      <p style="margin:0;color:#444444;">If you have any questions, reply to this email or message us on WhatsApp.</p>
    `,
  });

  return { subject, text, html };
}

export function cartReminderEmail(input: {
  firstName?: string;
  linesLabel: string;
  shopUrl: string;
  unsubscribeUrl: string;
}): EmailContent {
  const greeting = input.firstName ? `Hello ${input.firstName},` : "Hello,";
  const footerNote =
    "You’re receiving this because you left items in your Thruxta Vitals cart. " + COMPANY_BLURB;
  const subject = "Your Thruxta Vitals cart is still available";
  const text =
    `${greeting}\n\n` +
    `You left the following items in your Thruxta Vitals cart:\n` +
    `${input.linesLabel}\n\n` +
    `You can complete your order anytime and pay on delivery:\n` +
    `${input.shopUrl}\n\n` +
    `If you have any questions, reply to this email.\n\n` +
    `${footerNote}\n` +
    `Unsubscribe from marketing emails: ${input.unsubscribeUrl}\n\n` +
    `Kind regards,\n` +
    `Thruxta Vitals Customer Service`;

  const html = brandShell({
    preheader: "Your cart is still available — complete your order anytime.",
    title: "Your cart is waiting",
    unsubscribeUrl: input.unsubscribeUrl,
    footerNote,
    bodyHtml: `
      <p style="margin:0 0 14px;">${escapeHtml(greeting)}</p>
      <p style="margin:0 0 14px;">You left the following items in your cart:</p>
      <p style="margin:0 0 18px;padding:12px 14px;background:#fafafa;border:1px solid #ececec;border-radius:10px;color:#333333;">
        ${escapeHtml(input.linesLabel)}
      </p>
      <p style="margin:0 0 18px;">
        <a href="${escapeHtml(input.shopUrl)}" style="display:inline-block;background:#111111;color:#ffffff;text-decoration:none;padding:12px 18px;border-radius:999px;font-weight:700;font-size:14px;">
          Complete your order
        </a>
      </p>
      <p style="margin:0;color:#444444;">Payment is collected on delivery when you are ready.</p>
    `,
  });

  return { subject, text, html };
}

export function adminAccountOtpEmail(input: {
  code: string;
  minutes: number;
}): EmailContent {
  const footerNote =
    "You’re receiving this because someone asked to open Account settings in Thruxta Vitals admin.";
  const subject = "Your Account settings verification code";
  const text =
    `Account settings verification\n\n` +
    `Use this code to open Account settings in the Thruxta Vitals admin:\n\n` +
    `${input.code}\n\n` +
    `This code expires in about ${input.minutes} minutes.\n` +
    `If you did not request this, ignore this email and keep your admin password safe.\n\n` +
    `${footerNote}\n\n` +
    `Thruxta Vitals`;

  const html = brandShell({
    preheader: `Your verification code is ${input.code}`,
    title: "Account settings code",
    footerNote,
    bodyHtml: `
      <p style="margin:0 0 14px;">Use this code to open Account settings. It expires in about
        <strong>${input.minutes}</strong> minutes.</p>
      <p style="margin:0 0 16px;font-size:28px;letter-spacing:0.28em;font-weight:700;color:#111111;text-align:center;">
        ${escapeHtml(input.code)}
      </p>
      <p style="margin:0;color:#444444;">If you did not request this, ignore this email.</p>
    `,
  });

  return { subject, text, html };
}

export function adminLoginAlertEmail(input: {
  attemptedEmail: string;
  ip: string;
  when: string;
  attemptCount: number;
  lockMinutes: number;
}): EmailContent {
  const footerNote =
    "You’re receiving this because someone hit the failed admin sign-in limit on Thruxta Vitals.";
  const subject = "Alert: failed admin sign-in attempts";
  const text =
    `Security alert\n\n` +
    `Someone tried to sign in to the Thruxta Vitals admin and failed ${input.attemptCount} times.\n\n` +
    `Email tried: ${input.attemptedEmail}\n` +
    `IP: ${input.ip}\n` +
    `When: ${input.when}\n` +
    `Sign-in is locked for about ${input.lockMinutes} minutes for this IP/email.\n\n` +
    `If this was you, wait and try again with the correct password.\n` +
    `If it was not you, change the admin password and review recent access.\n\n` +
    `${footerNote}\n\n` +
    `Thruxta Vitals`;

  const html = brandShell({
    preheader: "Failed admin sign-in attempts were blocked.",
    title: "Failed admin sign-in",
    footerNote,
    bodyHtml: `
      <p style="margin:0 0 14px;">Someone tried to sign in to the admin panel and failed
        <strong>${input.attemptCount}</strong> times. Further attempts are blocked for about
        <strong>${input.lockMinutes}</strong> minutes.</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:0 0 16px;background:#fafafa;border:1px solid #ececec;border-radius:10px;">
        <tr>
          <td style="padding:12px 14px;font-size:13px;color:#666666;">Email tried</td>
          <td style="padding:12px 14px;font-size:14px;color:#111111;text-align:right;">${escapeHtml(input.attemptedEmail)}</td>
        </tr>
        <tr>
          <td style="padding:12px 14px;font-size:13px;color:#666666;border-top:1px solid #ececec;">IP</td>
          <td style="padding:12px 14px;font-size:14px;color:#111111;text-align:right;border-top:1px solid #ececec;">${escapeHtml(input.ip)}</td>
        </tr>
        <tr>
          <td style="padding:12px 14px;font-size:13px;color:#666666;border-top:1px solid #ececec;">When</td>
          <td style="padding:12px 14px;font-size:14px;color:#111111;text-align:right;border-top:1px solid #ececec;">${escapeHtml(input.when)}</td>
        </tr>
      </table>
      <p style="margin:0;color:#444444;">If this was not you, change the admin password and review recent access.</p>
    `,
  });

  return { subject, text, html };
}

export function broadcastEmail(input: {
  firstName?: string;
  subject: string;
  message: string;
  unsubscribeUrl: string;
}): EmailContent {
  const greeting = input.firstName ? `Hello ${input.firstName},` : "Hello,";
  const footerNote = `A message from Thruxta Vitals. ${COMPANY_BLURB}`;
  const text =
    `${greeting}\n\n${input.message}\n\n` +
    `${footerNote}\n` +
    `Unsubscribe from marketing emails: ${input.unsubscribeUrl}\n\n` +
    `Kind regards,\n` +
    `Thruxta Vitals`;
  const paragraphs = escapeHtml(input.message)
    .split(/\n{2,}/)
    .map((block) => `<p style="margin:0 0 14px;white-space:pre-wrap;">${block}</p>`)
    .join("");

  const html = brandShell({
    preheader: input.message.slice(0, 90),
    title: input.subject,
    footerNote,
    unsubscribeUrl: input.unsubscribeUrl,
    bodyHtml: `
      <p style="margin:0 0 14px;">${escapeHtml(greeting)}</p>
      ${paragraphs}
    `,
  });

  return { subject: input.subject, text, html };
}

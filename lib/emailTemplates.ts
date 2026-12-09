import { BRAND_LIME as BRAND_LIME_TOKEN, BRAND_LOGO_SRC } from "@/lib/brand";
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
  "Thruxta Vitals — CoQ10 and vitality supplements. Order online, pay on delivery across Nigeria.";

/** Absolute logo URL for email clients. */
function brandLogoUrl(): string {
  return `${siteUrl()}${BRAND_LOGO_SRC}`;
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

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(input.title)}</title>
</head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(input.preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:2px solid #111111;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="background:${BRAND_LIME};padding:18px 24px;">
              <a href="${escapeHtml(siteUrl())}" style="text-decoration:none;">
                <img
                  src="${escapeHtml(brandLogoUrl())}"
                  alt="Thruxta Vitals"
                  width="160"
                  style="display:block;width:160px;max-width:70%;height:auto;border:0;outline:none;"
                />
              </a>
              <div style="margin-top:12px;font-size:22px;line-height:1.25;color:#111111;font-weight:700;">${escapeHtml(input.title)}</div>
            </td>
          </tr>
          <tr>
            <td style="padding:24px;color:#111111;font-size:15px;line-height:1.55;font-family:Arial,Helvetica,sans-serif;">
              ${input.bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:16px 24px 22px;border-top:1px solid #ececec;background:#fafafa;font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#666666;line-height:1.5;">
              ${escapeHtml(input.footerNote || "Pay on delivery · Cash or bank transfer")}
              <div style="margin-top:8px;">© ${year} Thruxta Vitals</div>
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
}): EmailContent {
  const footerNote =
    "You’re receiving this because you placed an order with Thruxta Vitals. We’ll email you again when it’s confirmed, out for delivery, or delivered. Pay on delivery · Cash or bank transfer.";
  const subject = `Order ${input.orderNumber} received — Thruxta Vitals`;
  const text =
    `Hi ${input.firstName},\n\n` +
    `We received your Thruxta Vitals order ${input.orderNumber}.\n\n` +
    `${linesText(input.lines)}\n` +
    `Total: ${formatNgn(input.totalNgn)}\n\n` +
    `Our team will reach out soon to confirm delivery details.\n` +
    `Pay when the order arrives (cash or bank transfer).\n\n` +
    `${footerNote}\n\n` +
    `Thruxta Vitals`;

  const html = brandShell({
    preheader: `Order ${input.orderNumber} is in — we’ll confirm delivery soon.`,
    title: "Order received",
    footerNote,
    bodyHtml: `
      <p style="margin:0 0 14px;">Hi ${escapeHtml(input.firstName)},</p>
      <p style="margin:0 0 14px;">Thanks for ordering with Thruxta Vitals. We’ve got <strong>${escapeHtml(input.orderNumber)}</strong>.</p>
      ${linesHtml(input.lines)}
      <p style="margin:0 0 6px;font-size:16px;"><strong>Total ${escapeHtml(formatNgn(input.totalNgn))}</strong></p>
      <p style="margin:0 0 14px;color:#444444;">Pay on delivery — cash or bank transfer.</p>
      <p style="margin:0;color:#444444;">Our customer service team will reach out soon to confirm your delivery details. No need to message us first.</p>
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
}): EmailContent {
  const subject = `New order ${input.orderNumber} — Thruxta Vitals`;
  const text =
    `This order has been made.\n\n` +
    `Order: ${input.orderNumber}\n\n` +
    `${input.firstName} ${input.lastName}\n` +
    `${input.phone}\n${input.email || "(no email)"}\n${input.address}\n\n` +
    `${linesText(input.lines)}\n` +
    `Total: ${formatNgn(input.totalNgn)} (pay on delivery)` +
    (input.whatsappNote ? `\n\n${input.whatsappNote}` : "");

  const html = brandShell({
    preheader: `New checkout ${input.orderNumber} from ${input.firstName} ${input.lastName}.`,
    title: "New order",
    footerNote: "Internal shop notification · Pay on delivery",
    bodyHtml: `
      <p style="margin:0 0 14px;">A customer just placed an order.</p>
      <p style="margin:0 0 4px;font-size:13px;color:#666666;text-transform:uppercase;letter-spacing:0.08em;">Order</p>
      <p style="margin:0 0 14px;font-size:18px;font-weight:700;">${escapeHtml(input.orderNumber)}</p>
      ${linesHtml(input.lines)}
      <p style="margin:0 0 18px;font-size:16px;"><strong>Total ${escapeHtml(formatNgn(input.totalNgn))}</strong></p>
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

export function customerStatusEmail(input: {
  firstName: string;
  orderNumber: string;
  status: string;
  lines: Line[];
  totalNgn: number;
}): EmailContent {
  const label = statusLabel(input.status);
  const footerNote = orderStatusFooter(input.status);
  const subject = `Order ${input.orderNumber} update — ${label}`;
  const text =
    `Hi ${input.firstName},\n\n` +
    `Your Thruxta Vitals order ${input.orderNumber} is now: ${label}.\n\n` +
    `${linesText(input.lines)}\n` +
    `Total: ${formatNgn(input.totalNgn)}\n\n` +
    `Reply to this email or WhatsApp us if you need anything.\n\n` +
    `${footerNote}\n\n` +
    `Thruxta Vitals`;

  const html = brandShell({
    preheader: `Order ${input.orderNumber} is now ${label}.`,
    title: "Order update",
    footerNote,
    bodyHtml: `
      <p style="margin:0 0 14px;">Hi ${escapeHtml(input.firstName)},</p>
      <p style="margin:0 0 14px;">Your order <strong>${escapeHtml(input.orderNumber)}</strong> is now:</p>
      <p style="margin:0 0 16px;">
        <span style="display:inline-block;background:${BRAND_LIME};color:#111111;font-weight:700;padding:8px 12px;border-radius:999px;font-size:13px;">
          ${escapeHtml(label)}
        </span>
      </p>
      ${linesHtml(input.lines)}
      <p style="margin:0;font-size:16px;"><strong>Total ${escapeHtml(formatNgn(input.totalNgn))}</strong></p>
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
  const greeting = input.firstName ? `Hi ${input.firstName},` : "Hi,";
  const footerNote =
    "You’re receiving this because you left items in your Thruxta Vitals cart. " + COMPANY_BLURB;
  const subject = "Your Thruxta Vitals cart is waiting";
  const text =
    `${greeting}\n\n` +
    `You left items in your Thruxta Vitals cart: ${input.linesLabel}.\n` +
    `Finish the order and pay on delivery: ${input.shopUrl}\n\n` +
    `${footerNote}\n` +
    `Unsubscribe from marketing emails: ${input.unsubscribeUrl}\n\n` +
    `Thruxta Vitals`;

  const html = brandShell({
    preheader: "Your cart is still waiting — finish anytime.",
    title: "Your cart is waiting",
    unsubscribeUrl: input.unsubscribeUrl,
    footerNote,
    bodyHtml: `
      <p style="margin:0 0 14px;">${escapeHtml(greeting)}</p>
      <p style="margin:0 0 14px;">You left these items in your cart:</p>
      <p style="margin:0 0 18px;padding:12px 14px;background:#fafafa;border:1px solid #ececec;border-radius:10px;color:#333333;">
        ${escapeHtml(input.linesLabel)}
      </p>
      <p style="margin:0 0 18px;">
        <a href="${escapeHtml(input.shopUrl)}" style="display:inline-block;background:#111111;color:#ffffff;text-decoration:none;padding:12px 18px;border-radius:999px;font-weight:700;font-size:14px;">
          Continue to shop
        </a>
      </p>
      <p style="margin:0;color:#444444;">Pay on delivery when you’re ready.</p>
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
  const greeting = input.firstName ? `Hi ${input.firstName},` : "Hi,";
  const footerNote = `A message from Thruxta Vitals. ${COMPANY_BLURB}`;
  const text =
    `${greeting}\n\n${input.message}\n\n` +
    `${footerNote}\n` +
    `Unsubscribe from marketing emails: ${input.unsubscribeUrl}\n\n` +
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

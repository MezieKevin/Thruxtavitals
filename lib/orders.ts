import { formatNgn } from "@/lib/orderPricing";
import { WHATSAPP_WA } from "@/lib/contact";

export const ORDER_STATUSES = [
  "new",
  "confirmed",
  "out_for_delivery",
  "delivered",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as readonly string[]).includes(value);
}

export function statusLabel(status: string): string {
  switch (status) {
    case "new":
      return "New";
    case "confirmed":
      return "Confirmed";
    case "out_for_delivery":
      return "Out for delivery";
    case "delivered":
      return "Delivered";
    case "cancelled":
      return "Cancelled";
    default:
      return status;
  }
}

/** Forward-only fulfillment steps shown on the order list action bar. */
export const ORDER_STATUS_ACTIONS = [
  { status: "confirmed", label: "Confirmed" },
  { status: "out_for_delivery", label: "Shipped" },
  { status: "delivered", label: "Delivered" },
  { status: "cancelled", label: "Cancel" },
] as const;

const FLOW_RANK: Record<string, number> = {
  new: 0,
  confirmed: 1,
  out_for_delivery: 2,
  delivered: 3,
  cancelled: 4,
};

/**
 * Past / terminal statuses stay locked (forward-only).
 * Example: after Delivered, Confirmed + Shipped + Delivered are greyed;
 * after Cancelled, every action is locked.
 */
export function isOrderStatusActionLocked(currentStatus: string, actionStatus: string): boolean {
  if (currentStatus === actionStatus) return true;
  if (currentStatus === "cancelled") return true;
  if (actionStatus === "cancelled") {
    return currentStatus === "delivered";
  }
  const currentRank = FLOW_RANK[currentStatus] ?? 0;
  const actionRank = FLOW_RANK[actionStatus] ?? 0;
  return actionRank <= currentRank;
}

export function toWaNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("234")) return digits;
  if (digits.startsWith("0")) return `234${digits.slice(1)}`;
  if (digits.length === 10) return `234${digits}`;
  return digits;
}

export function waMeUrl(phone: string, message: string): string {
  return `https://wa.me/${toWaNumber(phone)}?text=${encodeURIComponent(message)}`;
}

type Line = { name: string; qty: number; lineTotalNgn: number };

/** Prefill for admin → customer WhatsApp / email composers. */
export function customerOutreachWhatsAppMessage(input: {
  firstName: string;
  orderNumber: string;
  status?: string;
}): string {
  const name = input.firstName.trim() || "there";
  const statusBlock = input.status
    ? `Current status: ${statusLabel(input.status)}\n\n`
    : "";
  return (
    `Hello ${name},\n\n` +
    `Thank you for ordering with Thruxta Vitals.\n\n` +
    `Order reference: ${input.orderNumber}\n` +
    statusBlock +
    `We are contacting you to confirm your order and arrange delivery. ` +
    `Payment is collected on delivery (cash or bank transfer).\n\n` +
    `Please reply to this message if your delivery address or contact details need updating.\n\n` +
    `Kind regards,\n` +
    `Thruxta Vitals Customer Service`
  );
}

/** Editable default for the branded admin → customer email action. */
export function customerOutreachEmailDraft(input: {
  firstName: string;
  orderNumber: string;
  status?: string;
}): string {
  return customerOutreachWhatsAppMessage(input);
}

export function customerOrderMessage(input: {
  orderNumber: string;
  lines: Line[];
  totalNgn: number;
  firstName: string;
  lastName: string;
  phone: string;
}): string {
  const linesText = input.lines
    .map((l) => `• ${l.name} × ${l.qty} = ${formatNgn(l.lineTotalNgn)}`)
    .join("\n");
  return (
    `Hello Thruxta Vitals,\n\n` +
    `I would like to place / confirm the following order.\n\n` +
    `Order reference: ${input.orderNumber}\n` +
    `${linesText}\n` +
    `Total: ${formatNgn(input.totalNgn)}\n\n` +
    `Name: ${input.firstName} ${input.lastName}\n` +
    `Phone / WhatsApp: ${input.phone}\n\n` +
    `Please confirm availability and delivery. Thank you.`
  );
}

export function adminFollowUpMessage(input: {
  firstName?: string;
  orderNumber: string;
  status: string;
  lines: { name: string; qty: number; available: boolean; stockNote: string }[];
  totalNgn: number;
}): string {
  const name = input.firstName?.trim() || "there";
  const label = statusLabel(input.status);
  const linesText = input.lines
    .map((l) => {
      const stock = l.available ? "available" : "currently unavailable";
      const note = l.stockNote.trim() ? ` — ${l.stockNote.trim()}` : "";
      return `• ${l.name} × ${l.qty} (${stock}${note})`;
    })
    .join("\n");

  let statusNote = "Please reply if you have any questions or need to update your delivery details.";
  switch (input.status) {
    case "confirmed":
      statusNote =
        "Your order has been confirmed. We will notify you again when it is out for delivery.";
      break;
    case "out_for_delivery":
      statusNote =
        "Your order is out for delivery. Please keep your phone reachable. Payment is due on arrival (cash or bank transfer).";
      break;
    case "delivered":
      statusNote =
        "We marked this order as delivered. Thank you for shopping with Thruxta Vitals — we hope you enjoy your products.";
      break;
    case "cancelled":
      statusNote =
        "This order has been cancelled. Reply to this message if you would like help placing a new order.";
      break;
    default:
      break;
  }

  return (
    `Hello ${name},\n\n` +
    `This is Thruxta Vitals regarding your order.\n\n` +
    `Order reference: ${input.orderNumber}\n` +
    `Status: ${label}\n\n` +
    `${linesText}\n` +
    `Total: ${formatNgn(input.totalNgn)} (pay on delivery)\n\n` +
    `${statusNote}\n\n` +
    `Kind regards,\n` +
    `Thruxta Vitals Customer Service`
  );
}

/** Prefill for abandoned-cart WhatsApp reminders. */
export function cartReminderWhatsAppMessage(input: {
  firstName?: string;
  linesLabel: string;
  shopUrl: string;
}): string {
  const name = input.firstName?.trim();
  const greeting = name ? `Hello ${name},` : "Hello,";
  return (
    `${greeting}\n\n` +
    `You left items in your Thruxta Vitals cart:\n` +
    `${input.linesLabel}\n\n` +
    `You can complete your order anytime and pay on delivery:\n` +
    `${input.shopUrl}\n\n` +
    `If you have any questions, simply reply to this message.\n\n` +
    `Kind regards,\n` +
    `Thruxta Vitals Customer Service`
  );
}

export function shopNotifyMessage(input: {
  orderNumber: string;
  lines: Line[];
  totalNgn: number;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  address: string;
  payOnDelivery?: boolean;
  paymentNote?: string;
}): string {
  const linesText = input.lines
    .map((l) => `• ${l.name} × ${l.qty} = ${formatNgn(l.lineTotalNgn)}`)
    .join("\n");
  const contact = [input.phone, input.email].filter(Boolean).join(" · ");
  const payment =
    input.paymentNote ||
    (input.payOnDelivery === false
      ? "Outside Lagos — arrange payment (not POD)"
      : "pay on delivery");
  return (
    `New order received\n\n` +
    `Order: ${input.orderNumber}\n` +
    `${linesText}\n` +
    `Total: ${formatNgn(input.totalNgn)} (${payment})\n\n` +
    `Customer: ${input.firstName} ${input.lastName}\n` +
    `${contact}\n` +
    `Address: ${input.address}`
  );
}

export const SHOP_WHATSAPP = WHATSAPP_WA;

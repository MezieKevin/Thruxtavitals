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
    `Hi Thruxta — new order ${input.orderNumber}\n` +
    `${linesText}\n` +
    `Total: ${formatNgn(input.totalNgn)}\n` +
    `Name: ${input.firstName} ${input.lastName}\n` +
    `Phone/WhatsApp: ${input.phone}\n` +
    `Please confirm on WhatsApp. Thanks!`
  );
}

export function adminFollowUpMessage(input: {
  orderNumber: string;
  status: string;
  lines: { name: string; qty: number; available: boolean; stockNote: string }[];
  totalNgn: number;
}): string {
  const linesText = input.lines
    .map((l) => {
      const stock = l.available ? "in stock" : "unavailable";
      const note = l.stockNote.trim() ? ` — ${l.stockNote.trim()}` : "";
      return `• ${l.name} × ${l.qty}: ${stock}${note}`;
    })
    .join("\n");
  return (
    `Thruxta Vitals — order ${input.orderNumber}\n` +
    `Status: ${statusLabel(input.status)}\n` +
    `${linesText}\n` +
    `Total: ${formatNgn(input.totalNgn)} (pay on delivery)\n` +
    `Reply here if you need a change.`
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
}): string {
  const linesText = input.lines
    .map((l) => `• ${l.name} × ${l.qty} = ${formatNgn(l.lineTotalNgn)}`)
    .join("\n");
  const contact = [input.phone, input.email].filter(Boolean).join(" · ");
  return (
    `This order has been made.\n\n` +
    `Order: ${input.orderNumber}\n` +
    `${linesText}\n` +
    `Total: ${formatNgn(input.totalNgn)} (pay on delivery)\n\n` +
    `Customer: ${input.firstName} ${input.lastName}\n` +
    `${contact}\n` +
    `Address: ${input.address}`
  );
}

export const SHOP_WHATSAPP = WHATSAPP_WA;

import { WHATSAPP_WA } from "@/lib/contact";

export function reviewWhatsAppUrl(message: string, waNumber = WHATSAPP_WA): string {
  return `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`;
}

export function buildSubmittedReviewWhatsAppMessage(opts: {
  name: string;
  rating: number;
  review: string;
  productLabel?: string;
}): string {
  const lines = [
    "Hello Thruxta Vitals,",
    "",
    "I would like to share the following product review:",
    opts.productLabel ? `Product: ${opts.productLabel}` : null,
    `Name: ${opts.name.trim()}`,
    `Rating: ${opts.rating} / 5`,
    "",
    opts.review.trim(),
    "",
    "Thank you.",
  ].filter((x): x is string => Boolean(x));
  return lines.join("\n");
}

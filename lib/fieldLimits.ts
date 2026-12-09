import { IMAGE_COPY_KEYS, type SiteCopyKey } from "@/lib/siteCopy";

/** Character caps for product admin fields — sized for shop cards / product UI. */
export const PRODUCT_LIMITS = {
  name: 80,
  slug: 60,
  subtitle: 140,
  brand: 60,
  tagline: 140,
  detailIntro: 600,
  stockNote: 80,
  imageAlt: 160,
  imageUrl: 500,
  promoLabel: 40,
  spec: 120,
  specsMax: 12,
  categoryLabel: 40,
  categoryDescription: 100,
  variantLabel: 40,
  variantOption: 40,
  variantOptionsText: 200,
  variantsMax: 6,
} as const;

const COPY_SHORT = 48;
const COPY_TITLE = 90;
const COPY_CTA = 36;
const COPY_LINE = 160;
const COPY_BODY = 600;
const COPY_IMAGE = 500;

const COPY_OVERRIDES: Partial<Record<SiteCopyKey, number>> = {
  brandName: 40,
  phone: 24,
  email: 120,
  address: 180,
  hours: 100,
  footerBlurb: 180,
  floatingBar: 140,
  promoLink: 40,
  promoOffer: 80,
  promoCta: 24,
  productDisclaimer: 280,
  productBackLink: 40,
  heroBody: 520,
  aboutBody: 520,
  testosteroneBody: 520,
  coq10Body: 520,
  bestsellersBody: 280,
  shopBody: 280,
  orderStartBody: 220,
  whyBuyClose: 280,
};

/** Per-key max for live site editor / site copy API. */
export function copyFieldMax(key: SiteCopyKey): number {
  if (IMAGE_COPY_KEYS.has(key)) return COPY_IMAGE;
  if (COPY_OVERRIDES[key] !== undefined) return COPY_OVERRIDES[key]!;
  if (
    key.endsWith("Body") ||
    key.endsWith("Intro") ||
    key.endsWith("Drop") ||
    key.endsWith("Result") ||
    key.endsWith("GoodNews") ||
    key.endsWith("Close") ||
    key.endsWith("Summary")
  ) {
    return COPY_BODY;
  }
  if (key.includes("Point") || key.endsWith("Offer")) return COPY_LINE;
  if (
    key.endsWith("Cta") ||
    key.endsWith("Pay") ||
    key.endsWith("Whatsapp") ||
    key.endsWith("Delivery") ||
    key.endsWith("Link")
  ) {
    return COPY_CTA;
  }
  if (
    key.endsWith("Eyebrow") ||
    key.endsWith("Title") ||
    key.endsWith("Headline") ||
    key.endsWith("Heading")
  ) {
    return COPY_TITLE;
  }
  return COPY_SHORT;
}

export function clampText(value: string, max: number): string {
  return value.slice(0, max);
}

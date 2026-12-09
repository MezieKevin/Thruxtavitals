import { formatNgn } from "@/lib/orderPricing";

export type PricedProduct = {
  priceNgn: number;
  compareAtNgn?: number;
  promoLabel?: string;
};

export type ProductPriceView = {
  priceNgn: number;
  compareAtNgn: number;
  onSale: boolean;
  percentOff: number;
  label: string;
  priceLabel: string;
  compareLabel: string;
};

/** Selling price vs optional compare-at (slash) price for promotions. */
export function productPriceView(product: PricedProduct): ProductPriceView {
  const priceNgn = Math.max(0, Math.round(product.priceNgn || 0));
  const compareAtNgn = Math.max(0, Math.round(product.compareAtNgn || 0));
  const onSale = compareAtNgn > priceNgn && priceNgn > 0;
  const percentOff = onSale ? Math.max(1, Math.round((1 - priceNgn / compareAtNgn) * 100)) : 0;
  const custom = (product.promoLabel || "").trim();
  const label = onSale ? custom || `${percentOff}% OFF` : "";
  return {
    priceNgn,
    compareAtNgn,
    onSale,
    percentOff,
    label,
    priceLabel: formatNgn(priceNgn),
    compareLabel: onSale ? formatNgn(compareAtNgn) : "",
  };
}

import { productPriceView, type PricedProduct } from "@/lib/productPricing";

export function ProductPrice({
  product,
  size = "md",
  className = "",
}: {
  product: PricedProduct;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const view = productPriceView(product);
  const priceClass =
    size === "lg" ? "text-2xl font-semibold" : size === "sm" ? "text-sm font-semibold" : "text-base font-semibold";
  const slashClass = size === "lg" ? "text-base" : size === "sm" ? "text-xs" : "text-sm";

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {view.onSale ? (
        <>
          <span className={`text-black/45 line-through decoration-black/40 ${slashClass}`}>
            {view.compareLabel}
          </span>
          <span className={`text-black ${priceClass}`}>{view.priceLabel}</span>
          <span className="inline-flex items-center rounded-full border border-black bg-[#c9fa49] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-black">
            {view.label}
          </span>
        </>
      ) : (
        <span className={`text-black ${priceClass}`}>{view.priceLabel}</span>
      )}
    </div>
  );
}

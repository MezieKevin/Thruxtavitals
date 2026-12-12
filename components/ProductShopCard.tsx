import Link from "next/link";
import { AddToCartButton } from "@/components/AddToCartButton";
import { ProductPrice } from "@/components/ProductPrice";
import { SiteImage } from "@/components/SiteImage";
import type { CatalogProduct } from "@/lib/catalog";
import { IMAGE_WIDTH } from "@/lib/imageUrl";
import { productPriceView } from "@/lib/productPricing";

function badgeFor(slug: string): { text: string; className: string } {
  if (slug === "coq10") {
    return { text: "HEART HEALTH", className: "bg-red-600 text-white" };
  }
  if (slug === "testosterone-booster-plus") {
    return { text: "VITALITY", className: "bg-red-600 text-white" };
  }
  return { text: "SUPPLEMENT", className: "bg-black text-white" };
}

export function ProductShopCard({
  product,
  anchorId,
  variant = "default",
  listClassName,
  cms = false,
}: {
  product: CatalogProduct | (CatalogProduct & Record<string, unknown>);
  anchorId?: string;
  /** Narrow card for horizontal scroll rows (e.g. product page cross-sell). */
  variant?: "default" | "carousel";
  /** Extra classes on the root `li` (e.g. responsive flex-basis for carousels). */
  listClassName?: string;
  cms?: boolean;
}) {
  const badge = badgeFor(product.slug);
  const pricing = productPriceView(product);
  const href = `/order/${product.slug}`;
  const carousel = variant === "carousel";
  const liCarouselFixed =
    carousel && !listClassName
      ? "w-[min(17.5rem,calc(100%-2.5rem))] sm:w-[18.75rem]"
      : "";

  return (
    <li
      id={anchorId}
      className={[
        "group relative min-w-0",
        carousel
          ? "shrink-0 snap-start scroll-mt-28 flex flex-col overflow-hidden rounded-xl border-2 border-black bg-white shadow-sm soft-lift"
          : "scroll-mt-28 flex flex-col overflow-hidden rounded-2xl border-2 border-black bg-white shadow-sm soft-lift",
        liCarouselFixed,
        listClassName ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {/* Full-card hit target — Add to cart sits above this with z-10. */}
      <Link
        href={href}
        data-cms-hint={cms ? `/admin/products/${product.slug}` : undefined}
        className="absolute inset-0 z-[1]"
        aria-label={`View ${product.name}`}
      />

      <div
        className={`relative bg-accent/10 ${carousel ? "aspect-[4/3]" : "aspect-[5/4]"}`}
        data-cms-hint={cms ? `/admin/products/${product.slug}` : undefined}
      >
        <span
          className={`absolute left-3 top-3 z-10 rounded-full font-bold uppercase tracking-wide text-white sm:left-4 sm:top-4 ${
            carousel
              ? "px-2 py-0.5 text-[9px] sm:text-[10px]"
              : "px-2.5 py-1 text-[10px]"
          } ${badge.className}`}
        >
          {badge.text}
        </span>
        {pricing.onSale ? (
          <span
            className={`absolute right-3 top-3 z-10 rounded-full border border-black bg-accent font-bold uppercase tracking-wide text-black sm:right-4 sm:top-4 ${
              carousel ? "px-2 py-0.5 text-[9px] sm:text-[10px]" : "px-2.5 py-1 text-[10px]"
            }`}
          >
            {pricing.label}
          </span>
        ) : null}
        <SiteImage
          src={product.image}
          alt={product.imageAlt}
          fill
          className="object-cover transition group-hover:opacity-95"
          deliveryWidth={IMAGE_WIDTH.card}
          sizes={
            carousel
              ? listClassName
                ? "(max-width: 768px) 100vw, (max-width: 1024px) 34vw, 26vw"
                : "(max-width: 640px) min(280px, 100vw), 300px"
              : "(max-width: 640px) 100vw, 50vw"
          }
        />
      </div>
      <div
        className="relative flex flex-1 flex-col p-4"
        data-cms-hint={cms ? `/admin/products/${product.slug}` : undefined}
      >
        <h3
          className={`font-semibold text-black transition group-hover:underline ${
            carousel ? "text-base sm:text-lg" : "text-lg"
          }`}
        >
          {product.name}
        </h3>
        <p
          className={`mt-1 leading-snug text-black/70 ${carousel ? "text-xs sm:text-sm" : "text-sm"}`}
        >
          {product.subtitle}
        </p>
        {product.brand ? (
          <p className={`mt-1.5 text-black/55 ${carousel ? "text-xs" : "text-sm"}`}>
            {product.brand}
          </p>
        ) : null}
        <p
          className={`mt-2 flex-1 text-black/70 ${
            carousel ? "line-clamp-2 text-xs sm:text-sm" : "text-sm"
          }`}
        >
          {product.specs[0]}
        </p>
        <ProductPrice product={product} size={carousel ? "sm" : "md"} className="mt-2" />
        {product.available === false ||
        (typeof product.stockQty === "number" && product.stockQty < 1) ? (
          <p className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-red-700">
            <span className="h-1.5 w-1.5 rounded-full bg-red-600" aria-hidden />
            Out of stock
          </p>
        ) : typeof product.stockQty === "number" ? (
          <p className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-full border border-black/15 bg-accent/35 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-black">
            <span className="h-1.5 w-1.5 rounded-full bg-accent ring-1 ring-black/40" aria-hidden />
            {product.stockQty} in stock
          </p>
        ) : null}
        <div className="relative z-[2]">
          <AddToCartButton
            slug={product.slug}
            available={
              product.available !== false &&
              !(typeof product.stockQty === "number" && product.stockQty < 1)
            }
            className={carousel ? "mt-3" : "mt-4"}
          />
        </div>
        <span
          className={`pointer-events-none inline-flex w-full items-center justify-center rounded-full border-2 border-black font-semibold text-black transition group-hover:bg-black group-hover:text-white ${
            carousel
              ? "mt-3 py-2 text-xs sm:mt-4 sm:py-2.5 sm:text-sm"
              : "mt-3 py-2.5 text-sm"
          }`}
          aria-hidden
        >
          View product & order
        </span>
      </div>
    </li>
  );
}

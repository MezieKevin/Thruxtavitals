import { AddReviewEntry } from "@/components/AddReviewEntry";
import { ReviewsCarousel } from "@/components/ReviewsCarousel";
import { StarRating } from "@/components/StarRating";
import { getSiteCopy } from "@/lib/catalog";
import { isCmsPreview } from "@/lib/cms";
import { getProductBySlug } from "@/lib/products";
import type { Review } from "@/lib/reviews";
import type { SiteCopyKey } from "@/lib/siteCopy";

type ReviewsSectionProps = {
  title?: string;
  titleKey?: SiteCopyKey;
  summaryKey?: SiteCopyKey;
  reviews: Review[];
  summaryLabel?: string;
  /** Prefills / locks the product on product pages. */
  reviewProductName?: string;
  productSlug?: string;
  products?: { slug: string; name: string }[];
};

export async function ReviewsSection({
  title = "Buyer reviews",
  titleKey,
  summaryKey,
  reviews,
  summaryLabel,
  reviewProductName,
  productSlug,
  products,
}: ReviewsSectionProps) {
  const [copy, cms] = await Promise.all([getSiteCopy(), isCmsPreview()]);
  const count = reviews.length;
  const avg =
    count === 0
      ? 5
      : Math.round(
          (reviews.reduce((sum, review) => sum + (review.rating || 5), 0) / count) * 10,
        ) / 10;
  const label =
    summaryLabel ??
    (count === 0
      ? "No reviews yet — be the first."
      : `${count} reviews · ${avg}★ average`);

  const cards = reviews.map((r) => {
    const product =
      products?.find((item) => item.slug === r.productSlug) ?? getProductBySlug(r.productSlug);
    return { ...r, productName: product?.name };
  });

  return (
    <section
      id="reviews"
      className="border-t border-black/10 bg-background px-4 py-16 sm:px-6 sm:py-20"
      aria-labelledby="reviews-heading"
    >
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-baseline sm:gap-x-4">
              <h2
                id="reviews-heading"
                className="text-2xl font-semibold tracking-tight text-black sm:text-3xl"
                data-cms={cms && titleKey ? titleKey : undefined}
              >
                {titleKey ? copy[titleKey] : title}
              </h2>
              <AddReviewEntry
                reviewProductName={reviewProductName}
                productSlug={productSlug}
                products={products ?? []}
              />
            </div>
            <p
              className="mt-2 text-sm text-black/60"
              data-cms={cms && summaryKey ? summaryKey : undefined}
            >
              {summaryKey ? copy[summaryKey] : label}
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-black/15 bg-black/5 px-4 py-2">
            <span className="text-lg font-semibold text-black">{avg.toFixed(1)}</span>
            <StarRating rating={Math.round(avg)} className="text-sm tracking-tight text-[#d4af37]" />
          </div>
        </div>

        <ReviewsCarousel reviews={cards} cms={cms} />
      </div>
    </section>
  );
}

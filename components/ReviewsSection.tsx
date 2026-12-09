import { AddReviewEntry } from "@/components/AddReviewEntry";
import { ReviewHelpfulButton } from "@/components/ReviewHelpfulButton";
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

  return (
    <section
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
            <p className="mt-2 text-sm text-black/60" data-cms={cms && summaryKey ? summaryKey : undefined}>
              {summaryKey ? copy[summaryKey] : label}
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-black/15 bg-black/5 px-4 py-2">
            <span className="text-lg font-semibold text-black">{avg.toFixed(1)}</span>
            <StarRating rating={Math.round(avg)} className="text-sm text-[#d4af37] tracking-tight" />
          </div>
        </div>

        <ul className="mt-10 grid gap-6 sm:grid-cols-2">
          {reviews.map((r) => {
            const product =
              products?.find((item) => item.slug === r.productSlug) ??
              getProductBySlug(r.productSlug);
            return (
              <li
                key={r.id}
                data-cms-hint={cms ? `/admin/reviews/${r.id}` : undefined}
                className="rounded-2xl border-2 border-black/10 bg-white p-6 shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-neutral-900 text-sm font-semibold text-[#d4af37]"
                    aria-hidden
                  >
                    {r.initials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-black">
                        {r.author}
                      </span>
                      <span className="text-xs text-black/45">
                        · {r.relativeTime}
                      </span>
                    </div>
                    {product ? (
                      <p className="mt-0.5 text-xs font-semibold text-neutral-800">
                        {product.name}
                      </p>
                    ) : null}
                    <div className="mt-1">
                      <StarRating rating={r.rating} />
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-black/75">
                      {r.body}
                    </p>
                    <ReviewHelpfulButton reviewId={r.id} initialHelpful={r.helpful} />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

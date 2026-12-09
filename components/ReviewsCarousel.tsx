"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ReviewHelpfulButton } from "@/components/ReviewHelpfulButton";
import { StarRating } from "@/components/StarRating";
import type { Review } from "@/lib/reviews";

type ReviewCard = Review & { productName?: string };

const AUTO_MS = 5500;
const GAP = 16;

function cardsPerView(width: number) {
  if (width >= 1024) return 3;
  if (width >= 640) return 2;
  return 1;
}

export function ReviewsCarousel({
  reviews,
  cms = false,
}: {
  reviews: ReviewCard[];
  cms?: boolean;
}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLUListElement>(null);
  const pausedRef = useRef(false);
  const [cardWidth, setCardWidth] = useState(0);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateLayout = useCallback(() => {
    const viewport = viewportRef.current;
    const el = scrollerRef.current;
    if (!viewport || !el) return;
    const view = viewport.clientWidth;
    const per = cardsPerView(view);
    const nextWidth = Math.max(0, (view - GAP * (per - 1)) / per);
    setCardWidth(nextWidth);

    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollLeft(scrollLeft > 2);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 2);
  }, []);

  const stepWidth = useCallback(() => {
    return cardWidth > 0 ? cardWidth + GAP : 0;
  }, [cardWidth]);

  /** Always advances forward; wrap jumps instantly so motion never reverses. */
  const scrollForward = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const step = stepWidth();
    if (step <= 0) return;
    const max = el.scrollWidth - el.clientWidth;
    if (max <= 2) return;
    const next = el.scrollLeft + step;
    if (next >= max - 4) {
      el.scrollTo({ left: 0, behavior: "auto" });
      return;
    }
    el.scrollBy({ left: step, behavior: "smooth" });
  }, [stepWidth]);

  const scrollBack = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const step = stepWidth();
    if (step <= 0) return;
    const max = el.scrollWidth - el.clientWidth;
    if (max <= 2) return;
    const next = el.scrollLeft - step;
    if (next <= 4) {
      el.scrollTo({ left: max, behavior: "auto" });
      return;
    }
    el.scrollBy({ left: -step, behavior: "smooth" });
  }, [stepWidth]);

  useEffect(() => {
    updateLayout();
    const viewport = viewportRef.current;
    const el = scrollerRef.current;
    if (!viewport || !el) return;
    el.addEventListener("scroll", updateLayout, { passive: true });
    const ro = new ResizeObserver(updateLayout);
    ro.observe(viewport);
    return () => {
      el.removeEventListener("scroll", updateLayout);
      ro.disconnect();
    };
  }, [reviews, updateLayout]);

  useEffect(() => {
    if (reviews.length < 2 || cardWidth <= 0) return;
    const id = window.setInterval(() => {
      if (pausedRef.current) return;
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      scrollForward();
    }, AUTO_MS);
    return () => window.clearInterval(id);
  }, [reviews.length, cardWidth, scrollForward]);

  if (reviews.length === 0) {
    return (
      <p className="mt-10 rounded-2xl border border-dashed border-black/20 bg-white/60 px-5 py-8 text-center text-sm text-black/55">
        No reviews yet — be the first to share how Thruxta worked for you.
      </p>
    );
  }

  return (
    <div
      className="relative mt-10"
      onMouseEnter={() => {
        pausedRef.current = true;
      }}
      onMouseLeave={() => {
        pausedRef.current = false;
      }}
      onFocusCapture={() => {
        pausedRef.current = true;
      }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          pausedRef.current = false;
        }
      }}
    >
      <button
        type="button"
        onClick={scrollBack}
        disabled={!canScrollLeft && !canScrollRight}
        className="absolute left-0 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-black/10 bg-white/95 text-lg font-medium text-black transition hover:bg-[#c9fa49] disabled:pointer-events-none disabled:opacity-30 sm:left-1"
        aria-label="Scroll reviews left"
      >
        ‹
      </button>
      <button
        type="button"
        onClick={scrollForward}
        disabled={!canScrollLeft && !canScrollRight}
        className="absolute right-0 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-black/10 bg-white/95 text-lg font-medium text-black transition hover:bg-[#c9fa49] disabled:pointer-events-none disabled:opacity-30 sm:right-1"
        aria-label="Scroll reviews right"
      >
        ›
      </button>

      <div ref={viewportRef} className="mx-11 overflow-hidden sm:mx-12">
        <ul
          ref={scrollerRef}
          className="flex snap-x snap-mandatory gap-4 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          aria-label="Buyer reviews"
          aria-roledescription="carousel"
        >
          {reviews.map((r) => (
            <li
              key={r.id}
              data-cms-hint={cms ? `/admin/reviews/${r.id}` : undefined}
              style={cardWidth > 0 ? { width: cardWidth } : undefined}
              className="flex w-full shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-black/[0.06] bg-white transition duration-300 hover:border-[#c9fa49]/40 sm:w-[calc(50%-0.5rem)] lg:w-[calc((100%-2rem)/3)]"
            >
              <div className="h-1 w-full bg-[#c9fa49]" aria-hidden />
              <div className="flex flex-1 flex-col p-5 sm:p-6">
                <div className="flex items-start gap-3">
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-neutral-950 text-sm font-semibold text-[#c9fa49] ring-2 ring-[#c9fa49]/30"
                    aria-hidden
                  >
                    {r.initials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="font-semibold text-black">{r.author}</span>
                      <span className="text-xs text-black/40">{r.relativeTime}</span>
                    </div>
                    {r.productName ? (
                      <p className="mt-1 inline-flex max-w-full truncate rounded-md bg-black/[0.04] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-black/70">
                        {r.productName}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="mt-4">
                  <StarRating rating={r.rating} className="text-sm text-[#d4af37]" />
                </div>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-black/75 line-clamp-5">
                  {r.body}
                </p>
                <div className="mt-4 border-t border-black/[0.06] pt-3">
                  <ReviewHelpfulButton reviewId={r.id} initialHelpful={r.helpful} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

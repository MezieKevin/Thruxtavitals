"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { CaptchaField } from "@/components/CaptchaField";
import { useRegisterModalOpen } from "@/components/ModalOverlayContext";
import { SiteSelect } from "@/components/SiteSelect";
import { apiSend } from "@/lib/apiClient";

type ProductOption = { slug: string; name: string };

type AddReviewEntryProps = {
  reviewProductName?: string;
  productSlug?: string;
  products?: ProductOption[];
};

function StarRatingInput({
  value,
  onChange,
  idPrefix,
}: {
  value: number;
  onChange: (n: number) => void;
  idPrefix: string;
}) {
  return (
    <div
      role="group"
      aria-labelledby={`${idPrefix}-rating-label`}
      aria-describedby={`${idPrefix}-rating-value`}
      className="flex flex-wrap gap-0.5"
    >
      <span id={`${idPrefix}-rating-value`} className="sr-only">
        {value > 0
          ? `Current rating: ${value} out of 5 stars`
          : "No rating selected yet"}
      </span>
      {[1, 2, 3, 4, 5].map((n) => {
        const selected = n <= value;
        return (
          <button
            key={n}
            type="button"
            aria-label={`Set rating to ${n} out of 5 stars`}
            className={`rounded px-0.5 text-3xl leading-none transition hover:scale-105 focus:outline-none focus:ring-2 focus:ring-[#c9fa49] ${
              selected ? "text-[#d4af37]" : "text-black/20"
            }`}
            onClick={() => onChange(n)}
          >
            {"\u2605"}
          </button>
        );
      })}
    </div>
  );
}

function AddReviewModal({
  open,
  onClose,
  productSlug,
  products,
}: {
  open: boolean;
  onClose: () => void;
  productSlug?: string;
  products: ProductOption[];
}) {
  useRegisterModalOpen(open);

  const titleId = useId();
  const ratingGroupId = useId();
  const [name, setName] = useState("");
  const [review, setReview] = useState("");
  const [rating, setRating] = useState(0);
  const [selectedSlug, setSelectedSlug] = useState(productSlug || products[0]?.slug || "");
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaReset, setCaptchaReset] = useState(0);
  const [errors, setErrors] = useState<{
    name?: string;
    review?: string;
    rating?: string;
    product?: string;
    form?: string;
  }>({});

  useEffect(() => {
    if (!open) return;
    setName("");
    setReview("");
    setRating(0);
    setSelectedSlug(productSlug || products[0]?.slug || "");
    setPending(false);
    setDone(false);
    setCaptchaToken("");
    setCaptchaReset((n) => n + 1);
    setErrors({});
  }, [open, productSlug, products]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  const validate = useCallback(() => {
    const next: typeof errors = {};
    if (!name.trim()) next.name = "Please enter your name.";
    if (rating < 1 || rating > 5) next.rating = "Tap a star rating from 1 to 5.";
    const body = review.trim();
    if (body.length < 8) next.review = "Please write a few words (at least 8 characters).";
    if (!selectedSlug) next.product = "Choose a product.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }, [name, rating, review, selectedSlug]);

  const submit = useCallback(async () => {
    if (!validate() || pending) return;
    if (!captchaToken) {
      setErrors({ form: "Complete the security check" });
      return;
    }
    setPending(true);
    setErrors({});
    try {
      await apiSend("/api/reviews", {
        method: "POST",
        body: {
          author: name.trim(),
          body: review.trim(),
          rating,
          productSlug: selectedSlug,
          captchaToken,
        },
        dedupeKey: "review:submit",
      });
      setDone(true);
    } catch (err) {
      setCaptchaToken("");
      setCaptchaReset((n) => n + 1);
      setErrors({ form: err instanceof Error ? err.message : "Could not send your review" });
    } finally {
      setPending(false);
    }
  }, [validate, pending, captchaToken, name, review, rating, selectedSlug]);

  if (!open) return null;

  const inputClass =
    "mt-1 w-full rounded-lg border border-black/20 bg-white px-3 py-2 text-black outline-none ring-[#c9fa49] focus:ring-2";
  const lockedProduct = Boolean(productSlug);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
      role="presentation"
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/60 soft-fade-in"
        aria-label="Close review form"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative z-10 flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border-2 border-black bg-white shadow-xl soft-pop-in"
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-black/10 bg-zinc-50 px-4 py-4 sm:px-6">
          <div className="min-w-0 pr-2">
            <h2 id={titleId} className="text-lg font-bold text-neutral-900 sm:text-xl">
              Leave a review
            </h2>
            <p className="mt-1 text-xs text-black/60 sm:text-sm">
              {done
                ? "Thanks — our team will review it before it goes live."
                : "Submit your review. Thruxta reviews it in admin before publishing."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-full border border-black/15 px-3 py-1.5 text-sm font-medium text-black soft-press hover:bg-black/5"
          >
            Close
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6 sm:py-6">
          {done ? (
            <div className="space-y-4 text-sm text-black/75">
              <p className="text-base font-semibold text-black">Review received.</p>
              <p>
                Our customer service team will check it. If approved, it will appear on the site.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-full bg-[#c9fa49] py-3 text-sm font-semibold text-black soft-press hover:brightness-95"
              >
                Done
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <label className="block text-sm font-medium text-black">
                Your name
                <input
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setErrors((x) => ({ ...x, name: undefined }));
                  }}
                  className={inputClass}
                  autoComplete="name"
                  placeholder="e.g. Chinedu O."
                />
                {errors.name ? (
                  <span className="mt-1 block text-xs text-red-600">{errors.name}</span>
                ) : null}
              </label>

              {!lockedProduct ? (
                <label className="block text-sm font-medium text-black">
                  Product
                  <SiteSelect
                    value={selectedSlug}
                    onChange={(value) => {
                      setSelectedSlug(value);
                      setErrors((x) => ({ ...x, product: undefined }));
                    }}
                    className={inputClass}
                    options={products.map((product) => ({
                      value: product.slug,
                      label: product.name,
                    }))}
                  />
                  {errors.product ? (
                    <span className="mt-1 block text-xs text-red-600">{errors.product}</span>
                  ) : null}
                </label>
              ) : null}

              <div>
                <p id={`${ratingGroupId}-rating-label`} className="text-sm font-medium text-black">
                  Star rating
                </p>
                <div className="mt-2">
                  <StarRatingInput
                    value={rating}
                    onChange={(n) => {
                      setRating(n);
                      setErrors((x) => ({ ...x, rating: undefined }));
                    }}
                    idPrefix={ratingGroupId}
                  />
                </div>
                {errors.rating ? (
                  <span className="mt-1 block text-xs text-red-600">{errors.rating}</span>
                ) : null}
              </div>

              <label className="block text-sm font-medium text-black">
                Your review
                <textarea
                  value={review}
                  onChange={(e) => {
                    setReview(e.target.value);
                    setErrors((x) => ({ ...x, review: undefined }));
                  }}
                  rows={4}
                  className={inputClass}
                  placeholder="Tell us what worked for you (or what didn’t)."
                />
                {errors.review ? (
                  <span className="mt-1 block text-xs text-red-600">{errors.review}</span>
                ) : null}
              </label>

              <CaptchaField onToken={setCaptchaToken} resetSignal={captchaReset} />

              {errors.form ? (
                <p className="text-sm font-medium text-red-600">{errors.form}</p>
              ) : null}

              <button
                type="button"
                disabled={pending || !captchaToken}
                onClick={() => void submit()}
                className="w-full rounded-full bg-[#c9fa49] py-3 text-sm font-semibold text-black soft-press hover:brightness-95 disabled:opacity-60"
              >
                {pending ? "Sending…" : "Submit review"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function AddReviewEntry({
  reviewProductName: _reviewProductName,
  productSlug,
  products = [],
}: AddReviewEntryProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="shrink-0 text-left text-sm font-semibold text-black underline decoration-black/30 underline-offset-4 hover:decoration-black"
      >
        Write a review
      </button>
      <AddReviewModal
        open={open}
        onClose={() => setOpen(false)}
        productSlug={productSlug}
        products={products}
      />
    </>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import { AdminToggle } from "@/components/admin/AdminToggle";
import { ConfirmDialog, type ConfirmDialogResult } from "@/components/ConfirmDialog";
import { SiteSelect } from "@/components/SiteSelect";
import { firstError, minLength, required } from "@/lib/validate";

export type ReviewFormValues = {
  id: string;
  author: string;
  body: string;
  productSlug: string;
  relativeTime: string;
  rating: number;
  status: "published" | "pending" | "draft";
};

const fieldClass =
  "mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900";
const errorClass = "mt-1 text-xs font-medium text-red-600";

export function ReviewForm({
  mode,
  review,
  products,
}: {
  mode: "create" | "edit";
  review: ReviewFormValues;
  products: { slug: string; name: string }[];
}) {
  const [fields, setFields] = useState(review);
  const [errors, setErrors] = useState<Partial<Record<keyof ReviewFormValues, string>>>({});
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [confirmSave, setConfirmSave] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saveResult, setSaveResult] = useState<ConfirmDialogResult | null>(null);
  const [deleteResult, setDeleteResult] = useState<ConfirmDialogResult | null>(null);

  const options = products.some((product) => product.slug === fields.productSlug)
    ? products
    : [...products, { slug: fields.productSlug, name: fields.productSlug }];

  function set<K extends keyof ReviewFormValues>(key: K, value: ReviewFormValues[K]) {
    setFields((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  function validate(): boolean {
    const next: Partial<Record<keyof ReviewFormValues, string>> = {};
    const authorError = firstError(required(fields.author, "Name"), minLength(fields.author, 2, "Name"));
    if (authorError) next.author = authorError;
    const bodyError = firstError(required(fields.body, "Review"), minLength(fields.body, 12, "Review"));
    if (bodyError) next.body = bodyError;
    if (!fields.productSlug.trim()) next.productSlug = "Choose a product";
    if (!Number.isFinite(fields.rating) || fields.rating < 1 || fields.rating > 5) {
      next.rating = "Choose 1–5 stars";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function requestSave(event: React.FormEvent) {
    event.preventDefault();
    setMessage("");
    setSaveResult(null);
    if (!validate()) return;
    setConfirmSave(true);
  }

  function closeSaveDialog() {
    const ok = saveResult?.ok;
    const created = mode === "create" && ok;
    setConfirmSave(false);
    setSaveResult(null);
    setPending(false);
    if (created) window.location.href = "/admin/reviews";
  }

  function closeDeleteDialog() {
    const ok = deleteResult?.ok;
    setConfirmDelete(false);
    setDeleteResult(null);
    setPending(false);
    if (ok) window.location.href = "/admin/reviews";
  }

  async function save() {
    if (pending || saveResult) return;
    setPending(true);
    setMessage("");
    setSaveResult(null);
    try {
      const payload = {
        author: fields.author.trim(),
        body: fields.body.trim(),
        productSlug: fields.productSlug,
        relativeTime: fields.relativeTime.trim() || "Recently",
        rating: fields.rating,
        status: fields.status,
      };
      const response = await fetch(
        mode === "create" ? "/api/admin/reviews" : `/api/admin/reviews/${review.id}`,
        {
          method: mode === "create" ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        const detail = data.error || "Could not save the review";
        setMessage(detail);
        setSaveResult({ ok: false, message: detail });
        return;
      }
      setMessage("Saved");
      setSaveResult({
        ok: true,
        message: mode === "create" ? "Review added." : "Review saved.",
      });
    } catch (error) {
      const detail = error instanceof Error ? error.message : "Could not save the review";
      setMessage(detail);
      setSaveResult({ ok: false, message: detail });
    } finally {
      setPending(false);
    }
  }

  async function remove() {
    if (pending || deleteResult) return;
    setPending(true);
    setDeleteResult(null);
    try {
      const response = await fetch(`/api/admin/reviews/${review.id}`, { method: "DELETE" });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        const detail = data.error || "Could not delete the review";
        setMessage(detail);
        setDeleteResult({ ok: false, message: detail });
        return;
      }
      setDeleteResult({ ok: true, message: "Review deleted." });
    } catch (error) {
      const detail = error instanceof Error ? error.message : "Could not delete the review";
      setMessage(detail);
      setDeleteResult({ ok: false, message: detail });
    } finally {
      setPending(false);
    }
  }

  const saveBody =
    fields.status === "published"
      ? "It will show on the homepage, shop, and product pages."
      : fields.status === "pending"
        ? "It will stay pending until you push it live."
        : "It will stay in draft and hidden from the shop until you publish it.";

  return (
    <>
      <form onSubmit={requestSave} className="space-y-4 soft-page-in">
        <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold">{mode === "create" ? "New review" : fields.author}</h2>
          <div className="mt-4">
            <AdminToggle
              checked={fields.status === "published"}
              onChange={(next) => set("status", next ? "published" : "draft")}
              label="Show on site"
              description="Pending customer reviews stay off until you push them. Draft hides without deleting."
              onLabel="Live on site"
              offLabel="Draft — hidden"
            />
          </div>
          {fields.status === "pending" ? (
            <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
              This review is still pending approval. Turning the toggle on publishes it now.
            </p>
          ) : null}

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium">
              Name
              <input
                required
                value={fields.author}
                onChange={(event) => set("author", event.target.value)}
                className={fieldClass}
              />
              {errors.author ? <p className={errorClass}>{errors.author}</p> : null}
            </label>
            <label className="text-sm font-medium">
              Product
              <SiteSelect
                value={fields.productSlug}
                onChange={(value) => set("productSlug", value)}
                className={fieldClass}
                options={options.map((product) => ({ value: product.slug, label: product.name }))}
              />
              {errors.productSlug ? <p className={errorClass}>{errors.productSlug}</p> : null}
            </label>
          </div>

          <div className="mt-3">
            <p className="text-sm font-medium">Stars</p>
            <div className="mt-2 flex flex-wrap gap-1">
              {[1, 2, 3, 4, 5].map((n) => {
                const selected = n <= fields.rating;
                return (
                  <button
                    key={n}
                    type="button"
                    aria-label={`${n} stars`}
                    onClick={() => set("rating", n)}
                    className={`rounded px-1 text-2xl leading-none soft-press ${
                      selected ? "text-[#d4af37]" : "text-zinc-300"
                    }`}
                  >
                    ★
                  </button>
                );
              })}
            </div>
            {errors.rating ? <p className={errorClass}>{errors.rating}</p> : null}
          </div>

          <label className="mt-3 block text-sm font-medium">
            Review
            <textarea
              required
              value={fields.body}
              onChange={(event) => set("body", event.target.value)}
              rows={5}
              className={fieldClass}
            />
            {errors.body ? <p className={errorClass}>{errors.body}</p> : null}
          </label>
          <label className="mt-3 block text-sm font-medium">
            Time label
            <input
              value={fields.relativeTime}
              onChange={(event) => set("relativeTime", event.target.value)}
              placeholder="2 weeks ago"
              className={fieldClass}
            />
          </label>
        </section>

        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-zinc-200 bg-white px-5 py-4 shadow-sm">
          <button
            type="submit"
            disabled={pending}
            className="rounded-lg bg-zinc-950 px-4 py-2.5 text-sm font-semibold text-white soft-press disabled:opacity-60"
          >
            {mode === "create" ? "Add review" : "Save review"}
          </button>
          <Link href="/admin/reviews" className="text-sm font-semibold text-zinc-600 underline">
            Back to reviews
          </Link>
          {mode === "edit" ? (
            <button
              type="button"
              disabled={pending}
              onClick={() => setConfirmDelete(true)}
              className="ml-auto text-sm font-semibold text-red-600 soft-press"
            >
              Delete review
            </button>
          ) : null}
          {message ? <p className="text-sm text-zinc-600">{message}</p> : null}
        </div>
      </form>

      <ConfirmDialog
        open={confirmSave}
        title={mode === "create" ? "Save this review?" : "Save review changes?"}
        body={saveBody}
        confirmLabel={mode === "create" ? "Add review" : "Save changes"}
        pending={pending}
        result={saveResult}
        onCancel={closeSaveDialog}
        onConfirm={() => void save()}
      />
      <ConfirmDialog
        open={confirmDelete}
        title="Delete review?"
        body={`${fields.author}'s review will leave the shop.`}
        confirmLabel="Delete review"
        tone="danger"
        pending={pending}
        result={deleteResult}
        onCancel={closeDeleteDialog}
        onConfirm={() => void remove()}
      />
    </>
  );
}

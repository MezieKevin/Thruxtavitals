"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmDialog, type ConfirmDialogResult } from "@/components/ConfirmDialog";

export function ReviewModeration({
  reviewId,
  status,
}: {
  reviewId: string;
  status: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [action, setAction] = useState<"publish" | "draft" | null>(null);
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<ConfirmDialogResult | null>(null);

  function closeDialog() {
    const ok = result?.ok;
    setAction(null);
    setResult(null);
    setPending(false);
    if (ok) router.refresh();
  }

  async function run() {
    if (!action || pending || result) return;
    setPending(true);
    setMessage("");
    setResult(null);
    try {
      const response = await fetch(`/api/admin/reviews/${reviewId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: action === "publish" ? "published" : "draft",
          relativeTime: action === "publish" ? "Just now" : undefined,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        const detail = data.error || "Could not update the review";
        setMessage(detail);
        setResult({ ok: false, message: detail });
        return;
      }
      setResult({
        ok: true,
        message: action === "publish" ? "Review is live on the site." : "Review moved to draft.",
      });
    } catch (error) {
      const detail = error instanceof Error ? error.message : "Could not update the review";
      setMessage(detail);
      setResult({ ok: false, message: detail });
    } finally {
      setPending(false);
    }
  }

  const isLive = status === "published";

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {!isLive ? (
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              setResult(null);
              setAction("publish");
            }}
            className="rounded-md bg-accent px-2.5 py-1.5 text-xs font-semibold text-black soft-press disabled:opacity-60"
          >
            Push to site
          </button>
        ) : (
          <span className="text-xs font-semibold text-emerald-700">Live</span>
        )}
        {status !== "draft" ? (
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              setResult(null);
              setAction("draft");
            }}
            className="rounded-md border border-zinc-300 px-2.5 py-1.5 text-xs font-semibold text-zinc-700 soft-press disabled:opacity-60"
          >
            Draft
          </button>
        ) : (
          <span className="text-xs font-semibold text-zinc-500">Draft</span>
        )}
      </div>
      {message ? <p className="mt-1 text-xs text-red-600">{message}</p> : null}
      <ConfirmDialog
        open={action === "publish"}
        title="Publish this review?"
        body="Approve it to show on the homepage, shop, and product pages. You can move it back to draft anytime."
        confirmLabel="Push to site"
        pending={pending}
        result={result}
        onCancel={closeDialog}
        onConfirm={() => void run()}
      />
      <ConfirmDialog
        open={action === "draft"}
        title="Move review to draft?"
        body="It will hide from the shop. You can push it live again anytime."
        confirmLabel="Move to draft"
        pending={pending}
        result={result}
        onCancel={closeDialog}
        onConfirm={() => void run()}
      />
    </>
  );
}

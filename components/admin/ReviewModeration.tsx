"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmDialog } from "@/components/ConfirmDialog";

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

  async function run() {
    if (!action) return;
    setPending(true);
    setMessage("");
    const response = await fetch(`/api/admin/reviews/${reviewId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: action === "publish" ? "published" : "draft",
        relativeTime: action === "publish" ? "Just now" : undefined,
      }),
    });
    const data = (await response.json()) as { error?: string };
    setPending(false);
    setAction(null);
    if (!response.ok) {
      setMessage(data.error || "Could not update the review");
      return;
    }
    router.refresh();
  }

  const isLive = status === "published";

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {!isLive ? (
          <button
            type="button"
            disabled={pending}
            onClick={() => setAction("publish")}
            className="rounded-md bg-[#c9fa49] px-2.5 py-1.5 text-xs font-semibold text-black soft-press disabled:opacity-60"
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
            onClick={() => setAction("draft")}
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
        body="It will show on the homepage, shop, and product pages. You can move it back to draft anytime."
        confirmLabel="Push to site"
        pending={pending}
        onCancel={() => {
          if (!pending) setAction(null);
        }}
        onConfirm={() => void run()}
      />
      <ConfirmDialog
        open={action === "draft"}
        title="Move review to draft?"
        body="It will hide from the shop. You can push it live again anytime."
        confirmLabel="Move to draft"
        pending={pending}
        onCancel={() => {
          if (!pending) setAction(null);
        }}
        onConfirm={() => void run()}
      />
    </>
  );
}

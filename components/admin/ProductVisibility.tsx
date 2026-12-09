"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmDialog, type ConfirmDialogResult } from "@/components/ConfirmDialog";

export function ProductVisibility({
  slug,
  status,
}: {
  slug: string;
  status: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [action, setAction] = useState<"publish" | "draft" | null>(null);
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<ConfirmDialogResult | null>(null);

  const isLive = status !== "draft";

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
      const response = await fetch(`/api/admin/products/${slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: action === "publish" ? "published" : "draft",
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        const detail = data.error || "Could not update the product";
        setMessage(detail);
        setResult({ ok: false, message: detail });
        return;
      }
      setResult({
        ok: true,
        message: action === "publish" ? "Product is live on the site." : "Product moved to draft.",
      });
    } catch (error) {
      const detail = error instanceof Error ? error.message : "Could not update the product";
      setMessage(detail);
      setResult({ ok: false, message: detail });
    } finally {
      setPending(false);
    }
  }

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
            className="rounded-md bg-[#c9fa49] px-2.5 py-1.5 text-xs font-semibold text-black soft-press disabled:opacity-60"
          >
            Push to site
          </button>
        ) : (
          <span className="text-xs font-semibold text-emerald-700">Live</span>
        )}
        {isLive ? (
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
        title="Publish this product?"
        body="It will show on the homepage and shop again."
        confirmLabel="Push to site"
        pending={pending}
        result={result}
        onCancel={closeDialog}
        onConfirm={() => void run()}
      />
      <ConfirmDialog
        open={action === "draft"}
        title="Move product to draft?"
        body="It will hide from the shop and homepage. You can publish it again anytime."
        confirmLabel="Move to draft"
        pending={pending}
        result={result}
        onCancel={closeDialog}
        onConfirm={() => void run()}
      />
    </>
  );
}

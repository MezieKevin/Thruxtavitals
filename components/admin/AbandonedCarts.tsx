"use client";

import { useState } from "react";
import { ConfirmDialog, type ConfirmDialogResult } from "@/components/ConfirmDialog";
import { formatNgn } from "@/lib/orderPricing";

type CartItem = { name: string; qty: number; lineTotalNgn: number };
type AbandonedCart = {
  id: string;
  phone: string;
  email: string;
  updatedAt: string;
  totalNgn: number;
  items: CartItem[];
};

export function AbandonedCarts({ carts }: { carts: AbandonedCart[] }) {
  const [pending, setPending] = useState("");
  const [message, setMessage] = useState("");
  const [selected, setSelected] = useState<AbandonedCart | null>(null);
  const [result, setResult] = useState<ConfirmDialogResult | null>(null);

  function closeDialog() {
    const ok = result?.ok;
    setSelected(null);
    setResult(null);
    setPending("");
    if (ok) {
      window.setTimeout(() => window.location.reload(), 400);
    }
  }

  async function remind() {
    if (!selected || pending || result) return;
    setPending(selected.id);
    setMessage("");
    setResult(null);
    try {
      const response = await fetch(`/api/admin/carts/${selected.id}/remind`, { method: "POST" });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        emailStatus?: string;
        emailError?: string;
        whatsappSent?: boolean;
        whatsappError?: string;
        waUrl?: string;
      };
      if (!response.ok) {
        const detail = data.error || "Could not send the reminder";
        setMessage(detail);
        setResult({ ok: false, message: detail });
        return;
      }
      if (data.waUrl && !data.whatsappSent) {
        window.open(data.waUrl, "_blank", "noopener,noreferrer");
      }
      const parts = [
        data.emailStatus
          ? data.emailError
            ? `Email ${data.emailStatus}: ${data.emailError}`
            : `Email ${data.emailStatus}`
          : "",
        data.whatsappSent
          ? "WhatsApp sent"
          : data.waUrl
            ? "WhatsApp opened"
            : data.whatsappError
              ? `WhatsApp: ${data.whatsappError}`
              : "",
      ].filter(Boolean);
      const summary = parts.join(" · ") || "Reminder sent";
      setMessage(summary);
      const failedEmail = data.emailStatus === "failed";
      setResult({
        ok: !failedEmail || Boolean(data.whatsappSent || data.waUrl),
        message: summary,
      });
    } catch (error) {
      const detail = error instanceof Error ? error.message : "Could not send the reminder";
      setMessage(detail);
      setResult({ ok: false, message: detail });
    } finally {
      setPending("");
    }
  }

  if (carts.length === 0) {
    return (
      <p className="mt-4 rounded-xl border border-dashed border-zinc-300 bg-white px-4 py-6 text-sm text-zinc-500">
        No abandoned carts. A cart shows here an hour after a guest leaves a phone or email without ordering.
      </p>
    );
  }

  return (
    <div className="mt-4 space-y-3">
      {carts.map((cart) => (
        <article
          key={cart.id}
          className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm soft-lift"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-semibold">{formatNgn(cart.totalNgn)}</p>
              <p className="text-sm text-zinc-600">
                {cart.items.map((item) => `${item.name} × ${item.qty}`).join(", ")}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {[cart.phone, cart.email].filter(Boolean).join(" · ")} ·{" "}
                {new Date(cart.updatedAt).toLocaleString("en-NG")}
              </p>
            </div>
            <button
              type="button"
              disabled={pending === cart.id}
              onClick={() => {
                setResult(null);
                setSelected(cart);
              }}
              className="rounded-lg bg-zinc-950 px-3 py-2 text-sm font-semibold text-white soft-press disabled:opacity-60"
            >
              Send reminder
            </button>
          </div>
        </article>
      ))}
      {message ? <p className="text-sm text-zinc-600">{message}</p> : null}

      <ConfirmDialog
        open={Boolean(selected)}
        title="Send cart reminder?"
        body={
          selected
            ? `Send a recovery reminder to ${[selected.phone, selected.email].filter(Boolean).join(" / ") || "this guest"}?`
            : ""
        }
        confirmLabel="Send reminder"
        pending={Boolean(selected && pending === selected.id)}
        result={result}
        onCancel={closeDialog}
        onConfirm={() => void remind()}
      />
    </div>
  );
}

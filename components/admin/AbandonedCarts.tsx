"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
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

  async function remind() {
    if (!selected) return;
    setPending(selected.id);
    setMessage("");
    const response = await fetch(`/api/admin/carts/${selected.id}/remind`, { method: "POST" });
    const data = (await response.json()) as {
      error?: string;
      emailStatus?: string;
      whatsappSent?: boolean;
      waUrl?: string;
    };
    setPending("");
    setSelected(null);
    if (!response.ok) {
      setMessage(data.error || "Could not send the reminder");
      return;
    }
    if (data.waUrl && !data.whatsappSent) window.open(data.waUrl, "_blank", "noopener,noreferrer");
    const parts = [
      data.emailStatus ? `Email ${data.emailStatus}` : "",
      data.whatsappSent ? "WhatsApp sent" : data.waUrl ? "WhatsApp opened" : "",
    ].filter(Boolean);
    setMessage(parts.join(" · ") || "Reminder sent");
    window.setTimeout(() => window.location.reload(), 600);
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
              onClick={() => setSelected(cart)}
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
        onCancel={() => {
          if (!pending) setSelected(null);
        }}
        onConfirm={() => void remind()}
      />
    </div>
  );
}

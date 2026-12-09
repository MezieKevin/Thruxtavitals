"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CallConfirmButton } from "@/components/CallConfirmButton";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { toWaNumber, waMeUrl } from "@/lib/orders";

const ACTIONS = [
  { status: "confirmed", label: "Confirmed" },
  { status: "out_for_delivery", label: "Shipped" },
  { status: "delivered", label: "Delivered" },
  { status: "cancelled", label: "Cancel" },
] as const;

export function OrderRowActions({
  orderId,
  status,
  phone,
  email,
  orderNumber,
  firstName,
}: {
  orderId: string;
  status: string;
  phone: string;
  email: string;
  orderNumber: string;
  firstName: string;
}) {
  const router = useRouter();
  const [current, setCurrent] = useState(status);
  const [pending, setPending] = useState(false);
  const [pendingStatus, setPendingStatus] = useState<string | null>(null);
  const [confirmEmail, setConfirmEmail] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

  const waDigits = toWaNumber(phone);
  const whatsappHref = waDigits
    ? waMeUrl(
        phone,
        `Hi ${firstName || "there"}, this is Thruxta Vitals about order ${orderNumber}.`,
      )
    : "";

  async function confirmStatus() {
    if (!pendingStatus || pendingStatus === current || pending) return;
    setPending(true);
    setError("");
    const response = await fetch(`/api/admin/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: pendingStatus }),
    });
    setPending(false);
    if (!response.ok) {
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      setError(data.error || "Could not update the order");
      setPendingStatus(null);
      return;
    }
    setCurrent(pendingStatus);
    setPendingStatus(null);
    router.refresh();
  }

  async function sendEmail() {
    setPending(true);
    setError("");
    setNote("");
    const response = await fetch(`/api/admin/orders/${orderId}/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ template: "status" }),
    });
    const data = (await response.json()) as { error?: string; email?: { status: string; error: string } };
    setPending(false);
    setConfirmEmail(false);
    if (!response.ok) {
      setError(data.error || "Could not send the email");
      return;
    }
    const statusText = data.email?.status ?? "queued";
    setNote(
      statusText === "sent"
        ? "Email sent"
        : statusText === "failed"
          ? data.email?.error || "Email failed"
          : "Email queued — add SMTP in Account to send.",
    );
    router.refresh();
  }

  const nextAction = ACTIONS.find((action) => action.status === pendingStatus);
  const cancelConfirm = pendingStatus === "cancelled";

  return (
    <>
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {ACTIONS.map((action) => {
            const active = current === action.status;
            const isCancel = action.status === "cancelled";
            return (
              <button
                key={action.status}
                type="button"
                disabled={pending || active}
                onClick={() => setPendingStatus(action.status)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-semibold soft-press ${
                  active
                    ? isCancel
                      ? "bg-zinc-200 text-zinc-700"
                      : "bg-[#c9fa49] text-black"
                    : isCancel
                      ? "border border-red-200 bg-white text-red-700 hover:bg-red-50 disabled:opacity-50"
                      : "border border-zinc-300 bg-white text-zinc-700 hover:border-zinc-400 hover:bg-zinc-50 disabled:opacity-50"
                }`}
              >
                {action.label}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {whatsappHref ? (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700 hover:border-[#c9fa49] hover:bg-[#c9fa49]/40"
            >
              WhatsApp
            </a>
          ) : null}
          <CallConfirmButton
            phone={phone}
            className="rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700 hover:border-zinc-400 hover:bg-zinc-50"
          />
          <button
            type="button"
            disabled={pending || !email.trim()}
            onClick={() => setConfirmEmail(true)}
            title={email.trim() ? undefined : "No email on this order"}
            className="rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700 hover:border-zinc-400 hover:bg-zinc-50 disabled:opacity-40"
          >
            Email
          </button>
        </div>
      </div>
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
      {note ? <p className="mt-1 text-xs text-zinc-600">{note}</p> : null}
      <ConfirmDialog
        open={Boolean(pendingStatus)}
        title={cancelConfirm ? "Cancel this order?" : "Update order status?"}
        body={
          cancelConfirm
            ? "Stock for these items will be returned to inventory."
            : `Mark this order as ${nextAction?.label ?? "updated"}?`
        }
        confirmLabel={cancelConfirm ? "Cancel order" : "Update status"}
        tone={cancelConfirm ? "danger" : "default"}
        pending={pending}
        onCancel={() => {
          if (!pending) setPendingStatus(null);
        }}
        onConfirm={() => void confirmStatus()}
      />
      <ConfirmDialog
        open={confirmEmail}
        title="Email this customer?"
        body={`Sends a branded order update for ${orderNumber} to ${email} through SMTP.`}
        confirmLabel="Send email"
        pending={pending}
        onCancel={() => {
          if (!pending) setConfirmEmail(false);
        }}
        onConfirm={() => void sendEmail()}
      />
    </>
  );
}

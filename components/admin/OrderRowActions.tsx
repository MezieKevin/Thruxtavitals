"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CallConfirmButton } from "@/components/CallConfirmButton";
import { ConfirmDialog, type ConfirmDialogResult } from "@/components/ConfirmDialog";
import { customerOutreachWhatsAppMessage, toWaNumber, waMeUrl } from "@/lib/orders";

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
  const [statusResult, setStatusResult] = useState<ConfirmDialogResult | null>(null);
  const [emailResult, setEmailResult] = useState<ConfirmDialogResult | null>(null);

  const waDigits = toWaNumber(phone);
  const whatsappHref = waDigits
    ? waMeUrl(
        phone,
        customerOutreachWhatsAppMessage({
          firstName,
          orderNumber,
          status: current,
        }),
      )
    : "";

  function closeStatusDialog() {
    const ok = statusResult?.ok;
    const saved = pendingStatus;
    setPendingStatus(null);
    setStatusResult(null);
    setPending(false);
    if (ok && saved) {
      setCurrent(saved);
      router.refresh();
    }
  }

  function closeEmailDialog() {
    setConfirmEmail(false);
    setEmailResult(null);
    setPending(false);
  }

  async function confirmStatus() {
    if (!pendingStatus || pendingStatus === current || pending || statusResult) return;
    setPending(true);
    setError("");
    setStatusResult(null);
    try {
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: pendingStatus }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        const detail = data.error || "Could not update the order";
        setError(detail);
        setStatusResult({ ok: false, message: detail });
        return;
      }
      const label = ACTIONS.find((a) => a.status === pendingStatus)?.label ?? pendingStatus;
      setStatusResult({ ok: true, message: `Order marked as ${label}.` });
    } catch (err) {
      const detail = err instanceof Error ? err.message : "Could not update the order";
      setError(detail);
      setStatusResult({ ok: false, message: detail });
    } finally {
      setPending(false);
    }
  }

  async function sendEmail() {
    if (pending || emailResult) return;
    setPending(true);
    setError("");
    setNote("");
    setEmailResult(null);
    try {
      const response = await fetch(`/api/admin/orders/${orderId}/email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ template: "status" }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        email?: { status?: string; error?: string };
      };
      if (!response.ok) {
        const detail = data.error || data.email?.error || "Could not send the email";
        setError(detail);
        setEmailResult({ ok: false, message: detail });
        return;
      }
      const statusText = data.email?.status ?? "queued";
      const detail =
        statusText === "sent"
          ? "Email sent"
          : statusText === "failed"
            ? data.email?.error || data.error || "Email failed"
            : data.email?.error
              ? `Email queued: ${data.email.error}`
              : "Email queued — add SMTP in Account to send.";
      const ok = statusText !== "failed";
      setNote(detail);
      setEmailResult({ ok, message: detail });
      if (ok) router.refresh();
    } catch (err) {
      const detail = err instanceof Error ? err.message : "Could not send the email";
      setError(detail);
      setEmailResult({ ok: false, message: detail });
    } finally {
      setPending(false);
    }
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
                onClick={() => {
                  setStatusResult(null);
                  setPendingStatus(action.status);
                }}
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
            onClick={() => {
              setEmailResult(null);
              setConfirmEmail(true);
            }}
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
        result={statusResult}
        onCancel={closeStatusDialog}
        onConfirm={() => void confirmStatus()}
      />
      <ConfirmDialog
        open={confirmEmail}
        title="Email this customer?"
        body={`Sends a branded order update for ${orderNumber} to ${email} through SMTP.`}
        confirmLabel="Send email"
        pending={pending}
        result={emailResult}
        onCancel={closeEmailDialog}
        onConfirm={() => void sendEmail()}
      />
    </>
  );
}

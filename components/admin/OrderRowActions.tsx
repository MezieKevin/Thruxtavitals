"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CallConfirmButton } from "@/components/CallConfirmButton";
import { ConfirmDialog, type ConfirmDialogResult } from "@/components/ConfirmDialog";
import {
  customerOutreachEmailDraft,
  customerOutreachWhatsAppMessage,
  isOrderStatusActionLocked,
  ORDER_STATUS_ACTIONS,
  toWaNumber,
  waMeUrl,
} from "@/lib/orders";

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
  const [emailDraft, setEmailDraft] = useState("");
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

  function openEmailDialog() {
    setEmailResult(null);
    setEmailDraft(
      customerOutreachEmailDraft({
        firstName,
        orderNumber,
        status: current,
      }),
    );
    setConfirmEmail(true);
  }

  function emailResultMessage(data: {
    error?: string;
    email?: { status?: string; error?: string } | null;
  }): { ok: boolean; message: string } {
    if (!data.email) {
      return {
        ok: true,
        message: email.trim()
          ? "Status saved."
          : "Status saved. No customer email on this order, so nothing was sent.",
      };
    }
    const statusText = data.email.status ?? "queued";
    if (statusText === "sent") {
      return { ok: true, message: "Status saved and email sent to the customer." };
    }
    if (statusText === "failed") {
      return {
        ok: false,
        message: data.email.error || data.error || "Status saved, but the email failed.",
      };
    }
    return {
      ok: true,
      message: data.email.error
        ? `Status saved. Email queued: ${data.email.error}`
        : "Status saved. Email queued for delivery.",
    };
  }

  async function confirmStatus() {
    if (!pendingStatus || pendingStatus === current || pending || statusResult) return;
    if (isOrderStatusActionLocked(current, pendingStatus)) return;
    setPending(true);
    setError("");
    setNote("");
    setStatusResult(null);
    try {
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: pendingStatus }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        email?: { status?: string; error?: string } | null;
      };
      if (!response.ok) {
        const detail = data.error || "Could not update the order";
        setError(detail);
        setStatusResult({ ok: false, message: detail });
        return;
      }
      const result = emailResultMessage(data);
      setNote(result.message);
      setStatusResult(result);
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
    if (emailDraft.trim().length < 8) {
      setEmailResult({
        ok: false,
        message: "Write a message for the customer before sending.",
      });
      return;
    }
    setPending(true);
    setError("");
    setNote("");
    setEmailResult(null);
    try {
      const response = await fetch(`/api/admin/orders/${orderId}/email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ template: "outreach", message: emailDraft.trim() }),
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
              : "Email queued — check Integrations / Outbox.";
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

  const nextAction = ORDER_STATUS_ACTIONS.find((action) => action.status === pendingStatus);
  const cancelConfirm = pendingStatus === "cancelled";

  return (
    <>
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {ORDER_STATUS_ACTIONS.map((action) => {
            const active = current === action.status;
            const locked = isOrderStatusActionLocked(current, action.status);
            const isCancel = action.status === "cancelled";
            return (
              <button
                key={action.status}
                type="button"
                disabled={pending || locked}
                onClick={() => {
                  if (locked) return;
                  setStatusResult(null);
                  setPendingStatus(action.status);
                }}
                title={
                  locked && !active
                    ? "This status no longer applies for this order"
                    : active
                      ? "Current status"
                      : undefined
                }
                className={`rounded-md px-2.5 py-1.5 text-xs font-semibold soft-press ${
                  active
                    ? isCancel
                      ? "cursor-default bg-zinc-300 text-zinc-700"
                      : "cursor-default bg-accent text-black"
                    : locked
                      ? "cursor-not-allowed border border-zinc-200 bg-zinc-100 text-zinc-400"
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
              className="rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700 hover:border-accent hover:bg-accent/40"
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
            onClick={openEmailDialog}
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
            ? "Stock for these items will be returned to inventory. The customer will get a status email if one is on the order."
            : `Mark this order as ${nextAction?.label ?? "updated"}? The customer will get a status email if one is on the order.`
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
        body={`Edit the message below, then send a branded Thruxta email about ${orderNumber} to ${email}.`}
        confirmLabel="Send branded email"
        pending={pending}
        result={emailResult}
        messageLabel="Your message"
        messageValue={emailDraft}
        messageRequired
        messagePlaceholder="Write what you want the customer to read…"
        onMessageChange={setEmailDraft}
        onCancel={closeEmailDialog}
        onConfirm={() => void sendEmail()}
      />
    </>
  );
}

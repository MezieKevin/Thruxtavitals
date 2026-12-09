"use client";

import { useState } from "react";
import { CallConfirmButton } from "@/components/CallConfirmButton";
import { ConfirmDialog, type ConfirmDialogResult } from "@/components/ConfirmDialog";
import { SiteSelect } from "@/components/SiteSelect";
import {
  customerOutreachWhatsAppMessage,
  ORDER_STATUSES,
  statusLabel,
  toWaNumber,
  waMeUrl,
} from "@/lib/orders";

export function OrderActions({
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
  const [current, setCurrent] = useState(status);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [nextStatus, setNextStatus] = useState<string | null>(null);
  const [confirmEmail, setConfirmEmail] = useState<"confirmation" | "status" | null>(null);
  const [statusResult, setStatusResult] = useState<ConfirmDialogResult | null>(null);
  const [emailResult, setEmailResult] = useState<ConfirmDialogResult | null>(null);

  const waDigits = toWaNumber(phone);
  const whatsappChatHref = waDigits
    ? waMeUrl(
        phone,
        customerOutreachWhatsAppMessage({
          firstName,
          orderNumber,
          status: current,
        }),
      )
    : "";
  const whatsappCallHref = waDigits ? `https://wa.me/${waDigits}` : "";

  function closeStatusDialog() {
    const ok = statusResult?.ok;
    const saved = nextStatus;
    setNextStatus(null);
    setStatusResult(null);
    setPending(false);
    if (ok && saved) {
      setCurrent(saved);
      setMessage("Status saved");
    }
  }

  function closeEmailDialog() {
    setConfirmEmail(null);
    setEmailResult(null);
    setPending(false);
  }

  async function saveStatus() {
    if (!nextStatus || pending || statusResult) return;
    setPending(true);
    setMessage("");
    setStatusResult(null);
    try {
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        const detail = data.error || "Could not update the status";
        setMessage(detail);
        setStatusResult({ ok: false, message: detail });
        return;
      }
      setStatusResult({
        ok: true,
        message: `Order marked as ${statusLabel(nextStatus)}.`,
      });
    } catch (error) {
      const detail = error instanceof Error ? error.message : "Could not update the status";
      setMessage(detail);
      setStatusResult({ ok: false, message: detail });
    } finally {
      setPending(false);
    }
  }

  async function sendEmail() {
    if (!confirmEmail || pending || emailResult) return;
    setPending(true);
    setMessage("");
    setEmailResult(null);
    try {
      const response = await fetch(`/api/admin/orders/${orderId}/email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ template: confirmEmail }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        email?: { status?: string; error?: string };
      };
      if (!response.ok) {
        const detail = data.error || data.email?.error || "Could not send the email";
        setMessage(detail);
        setEmailResult({ ok: false, message: detail });
        return;
      }
      const statusText = data.email?.status ?? "queued";
      const detail =
        statusText === "sent"
          ? "Email sent via SMTP."
          : statusText === "failed"
            ? data.email?.error || data.error || "Email failed"
            : data.email?.error
              ? `Email queued: ${data.email.error}`
              : "Email queued. Add SMTP settings in Account to send it.";
      const ok = statusText !== "failed";
      setMessage(detail);
      setEmailResult({ ok, message: detail });
    } catch (error) {
      const detail = error instanceof Error ? error.message : "Could not send the email";
      setMessage(detail);
      setEmailResult({ ok: false, message: detail });
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm soft-lift">
      <label className="block text-sm font-medium">
        Status
        <SiteSelect
          value={current}
          disabled={pending}
          onChange={(value) => {
            if (value === current) return;
            setStatusResult(null);
            setNextStatus(value);
          }}
          className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-black outline-none ring-[#c9fa49] focus:ring-2"
          options={ORDER_STATUSES.map((item) => ({ value: item, label: statusLabel(item) }))}
        />
      </label>

      <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-zinc-500">Contact customer</p>
      <div className="mt-2 grid gap-2">
        {whatsappChatHref ? (
          <a
            href={whatsappChatHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex justify-center rounded-lg bg-[#c9fa49] px-4 py-2.5 text-sm font-semibold text-black soft-press"
          >
            WhatsApp message
          </a>
        ) : null}
        {whatsappCallHref ? (
          <a
            href={whatsappCallHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex justify-center rounded-lg border border-zinc-300 px-4 py-2.5 text-sm font-semibold soft-press"
          >
            Open WhatsApp to call
          </a>
        ) : null}
        <CallConfirmButton
          phone={phone}
          label="Call phone"
          className="inline-flex justify-center rounded-lg border border-zinc-300 px-4 py-2.5 text-sm font-semibold soft-press"
        />
        <button
          type="button"
          disabled={pending || !email.trim()}
          onClick={() => {
            setEmailResult(null);
            setConfirmEmail("status");
          }}
          className="inline-flex justify-center rounded-lg border border-zinc-300 px-4 py-2.5 text-sm font-semibold soft-press disabled:opacity-40"
        >
          Email order update
        </button>
        <button
          type="button"
          disabled={pending || !email.trim()}
          onClick={() => {
            setEmailResult(null);
            setConfirmEmail("confirmation");
          }}
          className="inline-flex justify-center rounded-lg border border-zinc-300 px-4 py-2.5 text-sm font-semibold soft-press disabled:opacity-40"
        >
          Email order confirmation
        </button>
      </div>
      {!email.trim() ? (
        <p className="mt-2 text-xs text-zinc-500">No email on this order — WhatsApp or call instead.</p>
      ) : null}
      {message ? <p className="mt-3 text-sm text-black/70">{message}</p> : null}

      <ConfirmDialog
        open={Boolean(nextStatus)}
        title={nextStatus === "cancelled" ? "Cancel this order?" : "Update order status?"}
        body={
          nextStatus === "cancelled"
            ? "Stock for these items will be returned to inventory."
            : `Change this order to ${nextStatus ? statusLabel(nextStatus) : ""}?`
        }
        confirmLabel={nextStatus === "cancelled" ? "Cancel order" : "Update status"}
        tone={nextStatus === "cancelled" ? "danger" : undefined}
        pending={pending}
        result={statusResult}
        onCancel={closeStatusDialog}
        onConfirm={() => void saveStatus()}
      />
      <ConfirmDialog
        open={Boolean(confirmEmail)}
        title={confirmEmail === "status" ? "Email order update?" : "Email order confirmation?"}
        body={
          confirmEmail === "status"
            ? `Sends a branded status update for ${orderNumber} to ${email} through SMTP.`
            : `Sends the branded order confirmation for ${orderNumber} to ${email} through SMTP.`
        }
        confirmLabel="Send email"
        pending={pending}
        result={emailResult}
        onCancel={closeEmailDialog}
        onConfirm={() => void sendEmail()}
      />
    </div>
  );
}

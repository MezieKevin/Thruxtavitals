"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { VitalityIcon } from "@/components/VitalityIcon";

export type ConfirmDialogResult = {
  ok: boolean;
  message: string;
};

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "default",
  pending = false,
  result = null,
  messageLabel,
  messageValue,
  messagePlaceholder,
  messageRequired = false,
  onMessageChange,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  body: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "default" | "danger";
  pending?: boolean;
  /** When set, dialog shows this outcome instead of staying on Working… */
  result?: ConfirmDialogResult | null;
  /** Optional editable message (e.g. email body). */
  messageLabel?: string;
  messageValue?: string;
  messagePlaceholder?: string;
  messageRequired?: boolean;
  onMessageChange?: (value: string) => void;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const [mounted, setMounted] = useState(false);
  const settled = Boolean(result);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && (!pending || settled)) onCancel();
    }
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, pending, settled, onCancel]);

  if (!open || !mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[200] flex items-end justify-center p-4 sm:items-center"
      role="presentation"
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/60 backdrop-blur-[2px] soft-fade-in"
        aria-label="Close"
        disabled={pending && !settled}
        onClick={() => {
          if (!pending || settled) onCancel();
        }}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-white/10 bg-black text-white shadow-2xl soft-pop-in"
      >
        <div
          className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-accent/20 blur-3xl"
          aria-hidden
        />
        <div className="relative p-6 sm:p-7">
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
            <VitalityIcon className="h-4 w-4" />
            Thruxta Vitals
          </p>
          <h2 id="confirm-title" className="mt-2 text-xl font-semibold tracking-tight text-white">
            {settled ? (result!.ok ? "Done" : "Something went wrong") : title}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-white/70">
            {settled ? result!.message : body}
          </p>
          {!settled && onMessageChange ? (
            <label className="mt-4 block text-sm font-medium text-white/85">
              {messageLabel || "Message"}
              <textarea
                value={messageValue ?? ""}
                onChange={(event) => onMessageChange(event.target.value)}
                rows={7}
                disabled={pending}
                placeholder={messagePlaceholder}
                className="mt-2 w-full resize-y rounded-xl border border-white/20 bg-white/5 px-3 py-2.5 text-sm leading-relaxed text-white outline-none ring-accent placeholder:text-white/35 focus:ring-2 disabled:opacity-60"
              />
            </label>
          ) : null}
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            {settled ? (
              <button
                type="button"
                onClick={onCancel}
                className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-black soft-press transition hover:brightness-95"
              >
                Close
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={pending}
                  onClick={onCancel}
                  className="rounded-full border border-white/25 px-5 py-2.5 text-sm font-semibold text-white soft-press transition hover:bg-white/10 disabled:opacity-60"
                >
                  {cancelLabel}
                </button>
                <button
                  type="button"
                  disabled={
                    pending ||
                    (messageRequired && !(messageValue || "").trim())
                  }
                  onClick={onConfirm}
                  className={`rounded-full px-5 py-2.5 text-sm font-semibold soft-press transition disabled:opacity-60 ${
                    tone === "danger"
                      ? "bg-red-500 text-white hover:bg-red-400"
                      : "bg-accent text-black hover:brightness-95"
                  }`}
                >
                  {pending ? "Working…" : confirmLabel}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

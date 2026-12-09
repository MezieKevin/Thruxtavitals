"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/ConfirmDialog";

export function CallConfirmButton({
  phone,
  label = "Call",
  className,
}: {
  phone: string;
  label?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const trimmed = phone.trim();
  if (!trimmed) return null;

  const href = `tel:${trimmed}`;

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        {label}
      </button>
      <ConfirmDialog
        open={open}
        title="Call this number?"
        body={`${trimmed} — this opens your phone dialer.`}
        confirmLabel="Call now"
        cancelLabel="Not now"
        onCancel={() => setOpen(false)}
        onConfirm={() => {
          setOpen(false);
          window.location.href = href;
        }}
      />
    </>
  );
}

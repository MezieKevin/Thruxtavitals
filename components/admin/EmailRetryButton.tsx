"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function EmailRetryButton({
  emailId,
  status,
}: {
  emailId: string;
  status: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [note, setNote] = useState("");

  if (status === "sent") return null;

  async function retry() {
    setPending(true);
    setNote("");
    try {
      const response = await fetch(`/api/admin/emails/${emailId}/retry`, {
        method: "POST",
      });
      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        email?: { status: string; error: string };
      };
      if (!response.ok) {
        setNote(data.error || data.email?.error || "Retry failed");
        setPending(false);
        router.refresh();
        return;
      }
      const next = data.email?.status ?? "queued";
      setNote(
        next === "sent"
          ? "Sent"
          : next === "failed"
            ? data.email?.error || data.error || "Still failed"
            : "Queued",
      );
      router.refresh();
    } catch {
      setNote("Retry failed");
    }
    setPending(false);
  }

  return (
    <span className="inline-flex flex-col items-start gap-0.5">
      <button
        type="button"
        disabled={pending}
        onClick={retry}
        className="rounded-md border border-zinc-300 bg-white px-2.5 py-1 text-xs font-semibold text-black transition hover:bg-zinc-50 disabled:opacity-60 soft-press"
      >
        {pending ? "Retrying…" : "Retry"}
      </button>
      {note ? (
        <span
          className={`text-[11px] ${
            note === "Sent" ? "text-emerald-700" : "text-red-600"
          }`}
        >
          {note}
        </span>
      ) : null}
    </span>
  );
}

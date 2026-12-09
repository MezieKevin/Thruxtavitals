"use client";

import { useState } from "react";
import { ApiError, apiSend } from "@/lib/apiClient";

export function UnsubscribePanel({
  token,
  email,
  alreadyOptedOut,
}: {
  token: string;
  email: string;
  alreadyOptedOut: boolean;
}) {
  const [done, setDone] = useState(alreadyOptedOut);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function confirm() {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      await apiSend("/api/unsubscribe", {
        method: "POST",
        body: { token },
        dedupeKey: `unsubscribe:${token}`,
      });
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not unsubscribe");
    } finally {
      setPending(false);
    }
  }

  if (done) {
    return (
      <div className="mt-4">
        <p className="text-sm leading-relaxed text-zinc-700">
          <span className="font-semibold text-black">{email}</span> is unsubscribed from Thruxta Vitals
          marketing emails. You’ll still get order updates if you shop with us.
        </p>
        <p className="mt-4 inline-block rounded-full bg-[#c9fa49] px-3 py-1 text-xs font-semibold text-black">
          Unsubscribed
        </p>
      </div>
    );
  }

  return (
    <div className="mt-4">
      <p className="text-sm leading-relaxed text-zinc-700">
        Stop marketing emails for <span className="font-semibold text-black">{email}</span>? Order
        confirmations and delivery updates are not affected.
      </p>
      {error ? <p className="mt-3 text-sm font-medium text-red-600">{error}</p> : null}
      <button
        type="button"
        disabled={pending}
        onClick={() => void confirm()}
        className="mt-5 rounded-full bg-black px-5 py-2.5 text-sm font-semibold text-white soft-press disabled:opacity-60"
      >
        {pending ? "Working…" : "Unsubscribe"}
      </button>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { apiSend } from "@/lib/apiClient";

function storageKey(id: string) {
  return `thruxta_helpful_${id}`;
}

export function ReviewHelpfulButton({
  reviewId,
  initialHelpful,
}: {
  reviewId: string;
  initialHelpful: number;
}) {
  const [helpful, setHelpful] = useState(initialHelpful);
  const [marked, setMarked] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    try {
      setMarked(window.localStorage.getItem(storageKey(reviewId)) === "1");
    } catch {
      setMarked(false);
    }
  }, [reviewId]);

  async function markHelpful() {
    if (marked || pending) return;
    setPending(true);
    try {
      const data = await apiSend<{ ok?: boolean; helpful?: number }>(
        `/api/reviews/${encodeURIComponent(reviewId)}/helpful`,
        { method: "POST", dedupeKey: `helpful:${reviewId}` },
      );
      if (typeof data.helpful !== "number") {
        setPending(false);
        return;
      }
      setHelpful(data.helpful);
      setMarked(true);
      try {
        window.localStorage.setItem(storageKey(reviewId), "1");
      } catch {
        /* ignore */
      }
    } catch {
      /* ignore */
    }
    setPending(false);
  }

  return (
    <div className="mt-3 flex flex-wrap items-center gap-3">
      <p className="text-xs text-black/40">
        {helpful} found this helpful
      </p>
      {marked ? (
        <span className="text-xs font-semibold text-black/55">Marked helpful</span>
      ) : (
        <button
          type="button"
          disabled={pending}
          onClick={() => void markHelpful()}
          className="rounded-full border border-black/20 bg-white px-3 py-1 text-xs font-semibold text-black transition hover:border-[#c9fa49] hover:bg-[#c9fa49] disabled:opacity-60"
        >
          {pending ? "Saving…" : "Mark as helpful"}
        </button>
      )}
    </div>
  );
}

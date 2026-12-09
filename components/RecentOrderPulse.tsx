"use client";

import { useEffect, useState } from "react";
import { useModalOverlayOptional } from "@/components/ModalOverlayContext";
import {
  msUntilNextOrderBoundary,
  orderLineForSlot,
  orderPhase,
  orderSlot,
  type OrderPhase,
} from "@/lib/recentOrder";

/**
 * Site-wide social-proof alert. The line and the wait are chosen from the
 * clock, not from each tab, so every open tab shows the same name at the same
 * time. The wait after each alert changes: sometimes a few seconds, sometimes
 * several minutes, sometimes more than ten. Each exact full name is used once,
 * then only after every other full name.
 */
export function RecentOrderPulse() {
  const overlay = useModalOverlayOptional();
  const [line, setLine] = useState<string | null>(null);
  const [phase, setPhase] = useState<OrderPhase>("hidden");

  useEffect(() => {
    let cancelled = false;
    let timer = 0;

    const tick = () => {
      if (cancelled) return;
      const now = Date.now();
      const nextPhase = orderPhase(now);
      setPhase(nextPhase);
      if (nextPhase !== "hidden") {
        setLine(orderLineForSlot(orderSlot(now)));
      }
      timer = window.setTimeout(tick, Math.max(16, msUntilNextOrderBoundary(now)));
    };

    tick();

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  const blocked = overlay != null && overlay.openCount > 0;
  if (!line || phase === "hidden" || blocked) return null;

  return (
    <div
      className={`pointer-events-none fixed top-[4.75rem] right-3 z-[45] w-[min(22rem,calc(100vw-1.5rem))] sm:right-5 ${
        phase === "out" ? "recent-order-toast-out" : "recent-order-toast-in"
      }`}
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <div className="rounded-2xl border-2 border-black bg-white px-3.5 py-3 shadow-xl">
        <div className="flex items-start gap-2.5">
          <span className="relative mt-1 flex h-2.5 w-2.5 shrink-0">
            <span
              className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#c9fa49] opacity-70"
              aria-hidden
            />
            <span
              className="relative inline-flex h-2.5 w-2.5 rounded-full border border-black bg-[#c9fa49]"
              aria-hidden
            />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-black/55">
              Just ordered
            </p>
            <p className="mt-0.5 text-sm font-semibold leading-snug text-black">
              {line}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

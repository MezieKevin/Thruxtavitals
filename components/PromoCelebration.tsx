"use client";

import { useEffect, useState } from "react";
import { VitalityIcon } from "@/components/VitalityIcon";

const BURSTS = Array.from({ length: 18 }, (_, i) => i);

/** Short celebration when a discounted product page opens. */
export function PromoCelebration({
  active,
  label,
}: {
  active: boolean;
  label: string;
}) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!active) return;
    setShow(true);
    const timer = window.setTimeout(() => setShow(false), 2800);
    return () => window.clearTimeout(timer);
  }, [active]);

  if (!active || !show) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[90] overflow-hidden" aria-hidden>
      <div className="promo-celebrate-banner absolute left-1/2 top-20 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full border-2 border-black bg-[#c9fa49] px-4 py-2 text-sm font-bold uppercase tracking-wide text-black shadow-lg">
        <VitalityIcon className="h-4 w-4" />
        {label || "On sale"}
      </div>
      {BURSTS.map((i) => {
        const left = 8 + ((i * 37) % 84);
        const delay = (i % 6) * 0.08;
        const duration = 1.4 + (i % 5) * 0.15;
        const size = 6 + (i % 4) * 3;
        return (
          <span
            key={i}
            className="promo-celebrate-confetti absolute top-[-12px] rounded-sm bg-[#c9fa49]"
            style={{
              left: `${left}%`,
              width: size,
              height: size * 1.4,
              animationDelay: `${delay}s`,
              animationDuration: `${duration}s`,
              transform: `rotate(${i * 24}deg)`,
            }}
          />
        );
      })}
    </div>
  );
}

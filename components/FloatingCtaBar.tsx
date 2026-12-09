"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useModalOverlayOptional } from "@/components/ModalOverlayContext";
import { VitalityIcon } from "@/components/VitalityIcon";
import { dismissForSession, isSessionDismissed } from "@/lib/dismissSession";

const FOOTER_GAP_PX = 8;
const DEFAULT_BOTTOM_PX = 12;
const DISMISS_KEY = "floating-cta";

export function FloatingCtaBar({
  message,
  promoLink,
  promoOffer,
  promoCta,
  cms = false,
}: {
  message: string;
  promoLink: string;
  promoOffer: string;
  promoCta: string;
  cms?: boolean;
}) {
  const overlay = useModalOverlayOptional();
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");
  const isProductDetail =
    pathname.startsWith("/order/") && pathname !== "/order";

  const [bottomPx, setBottomPx] = useState(DEFAULT_BOTTOM_PX);
  const [visible, setVisible] = useState(() =>
    cms ? true : !isSessionDismissed(DISMISS_KEY),
  );

  const updateBottom = useCallback(() => {
    const footer = document.getElementById("site-footer");
    if (!footer) {
      setBottomPx(DEFAULT_BOTTOM_PX);
      return;
    }
    const rect = footer.getBoundingClientRect();
    const vh = window.innerHeight;
    // Place the bar's bottom edge just above the footer top (viewport coordinates).
    const neededFromViewportBottom = vh - rect.top + FOOTER_GAP_PX;
    setBottomPx(Math.max(DEFAULT_BOTTOM_PX, neededFromViewportBottom));
  }, []);

  useEffect(() => {
    let frame = 0;
    const scheduleUpdate = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(updateBottom);
    };

    scheduleUpdate();

    const onScroll = () => scheduleUpdate();

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", scheduleUpdate);

    const ro = new ResizeObserver(() => scheduleUpdate());
    const footer = document.getElementById("site-footer");
    if (footer) ro.observe(footer);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", scheduleUpdate);
      ro.disconnect();
    };
  }, [pathname, updateBottom]);

  const dismiss = useCallback(() => {
    if (!cms) dismissForSession(DISMISS_KEY);
    setVisible(false);
  }, [cms]);

  if (isAdmin || (overlay && overlay.openCount > 0) || !visible) {
    return null;
  }

  return (
    <div
      className="pointer-events-none fixed inset-x-0 z-50 flex justify-center px-3 pt-2 sm:px-4"
      style={{
        bottom: `calc(${bottomPx}px + env(safe-area-inset-bottom, 0px))`,
      }}
    >
      <div className="pointer-events-auto relative flex w-full max-w-4xl items-center gap-3 rounded-xl border border-black/80 bg-band-promo px-3 py-2.5 pr-11 shadow-md sm:gap-4 sm:rounded-2xl sm:border-2 sm:px-5 sm:py-3 sm:pr-14">
        <button
          type="button"
          onClick={dismiss}
          className="absolute right-1.5 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-black text-base font-medium leading-none text-white transition hover:bg-black/85 soft-press sm:right-3 sm:h-9 sm:w-9 sm:text-lg"
          aria-label="Dismiss this offer"
        >
          ×
        </button>
        <div className="min-w-0 flex-1 text-left">
          <p
            className="inline-flex items-start gap-1.5 text-[13px] font-semibold leading-snug text-black sm:items-center sm:gap-2 sm:text-base"
            data-cms={cms ? "floatingBar" : undefined}
          >
            <VitalityIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-black sm:mt-0 sm:h-4 sm:w-4" />
            {message}
          </p>
          <p className="mt-1 text-[12px] font-semibold leading-snug text-red-600 sm:mt-1.5 sm:text-sm">
            {isProductDetail ? (
              <a
                href="#order-product"
                className="underline decoration-red-600 underline-offset-2 hover:text-red-700"
              >
                <span data-cms={cms ? "promoLink" : undefined}>{promoLink}</span>{" "}
                <span data-cms={cms ? "promoOffer" : undefined}>{promoOffer}</span>
              </a>
            ) : (
              <Link
                href="/shop"
                className="underline decoration-red-600 underline-offset-2 hover:text-red-700"
              >
                <span data-cms={cms ? "promoLink" : undefined}>{promoLink}</span>{" "}
                <span data-cms={cms ? "promoOffer" : undefined}>{promoOffer}</span>
              </Link>
            )}
          </p>
        </div>
        {isProductDetail ? (
          <a
            href="#order-product"
            className="hidden shrink-0 items-center justify-center rounded-full bg-black px-5 py-2 text-xs font-bold uppercase tracking-wide text-white transition hover:bg-black/90 sm:inline-flex sm:px-6 sm:py-2.5 sm:text-sm"
          >
            <span data-cms={cms ? "promoCta" : undefined}>{promoCta}</span>
          </a>
        ) : (
          <Link
            href="/shop"
            className="hidden shrink-0 items-center justify-center rounded-full bg-black px-5 py-2 text-xs font-bold uppercase tracking-wide text-white transition hover:bg-black/90 sm:inline-flex sm:px-6 sm:py-2.5 sm:text-sm"
          >
            <span data-cms={cms ? "promoCta" : undefined}>{promoCta}</span>
          </Link>
        )}
      </div>
    </div>
  );
}

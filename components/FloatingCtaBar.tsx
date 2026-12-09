"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useModalOverlayOptional } from "@/components/ModalOverlayContext";
import { VitalityIcon } from "@/components/VitalityIcon";

const FOOTER_GAP_PX = 8;
const DEFAULT_BOTTOM_PX = 12;
const STORAGE_KEY = "thruxta_floating_cta_dismissed_v1";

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
  const [visible, setVisible] = useState<boolean | null>(cms ? true : null);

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
    if (cms) {
      setVisible(true);
      return;
    }
    const id = requestAnimationFrame(() => {
      try {
        setVisible(!sessionStorage.getItem(STORAGE_KEY));
      } catch {
        setVisible(true);
      }
    });
    return () => cancelAnimationFrame(id);
  }, [cms]);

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
    if (!cms) {
      try {
        sessionStorage.setItem(STORAGE_KEY, "1");
      } catch {
        /* ignore */
      }
    }
    setVisible(false);
  }, [cms]);

  if (isAdmin || (overlay && overlay.openCount > 0) || visible === null || !visible) {
    return null;
  }

  return (
    <div
      className="pointer-events-none fixed inset-x-0 z-50 flex justify-center px-3 pt-2 sm:px-4"
      style={{
        bottom: `calc(${bottomPx}px + env(safe-area-inset-bottom, 0px))`,
      }}
    >
      <div className="pointer-events-auto relative flex w-full max-w-4xl flex-col gap-2 rounded-2xl border-2 border-black bg-[#c9fa49] px-4 py-3 pr-12 shadow-lg sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5 sm:py-3 sm:pr-14">
        <button
          type="button"
          onClick={dismiss}
          className="absolute right-2 top-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black text-lg font-medium leading-none text-white transition hover:bg-black/85 soft-press sm:right-3 sm:top-1/2 sm:-translate-y-1/2"
          aria-label="Dismiss this offer"
        >
          ×
        </button>
        <div className="flex min-w-0 flex-col gap-1 text-center sm:text-left">
          <p
            className="inline-flex items-center justify-center gap-2 text-sm font-semibold leading-snug text-black sm:justify-start sm:text-base"
            data-cms={cms ? "floatingBar" : undefined}
          >
            <VitalityIcon className="hidden h-4 w-4 shrink-0 text-black sm:block" />
            {message}
          </p>
          <p className="text-xs font-semibold text-red-600 sm:text-sm">
            <Link
              href="/shop"
              className="underline decoration-red-600 underline-offset-2 hover:text-red-700"
              data-cms={cms ? "promoLink" : undefined}
            >
              {promoLink}
            </Link>{" "}
            <span data-cms={cms ? "promoOffer" : undefined}>{promoOffer}</span>
          </p>
        </div>
        {isProductDetail ? (
          <a
            href="#order-product"
            className="inline-flex shrink-0 items-center justify-center rounded-full bg-black px-6 py-2.5 text-sm font-bold uppercase tracking-wide text-white transition hover:bg-black/90"
          >
            <span data-cms={cms ? "promoCta" : undefined}>{promoCta}</span>
          </a>
        ) : (
          <Link
            href="/shop"
            className="inline-flex shrink-0 items-center justify-center rounded-full bg-black px-6 py-2.5 text-sm font-bold uppercase tracking-wide text-white transition hover:bg-black/90"
          >
            <span data-cms={cms ? "promoCta" : undefined}>{promoCta}</span>
          </Link>
        )}
      </div>
    </div>
  );
}

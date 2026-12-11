"use client";

import Image from "next/image";
import { useRef } from "react";
import {
  CATEGORY_ICON_SRC,
  SHOP_CATEGORIES,
  type ShopCategory,
  type ShopCategoryIcon,
} from "@/lib/shopCategories";

type CategoryCarouselProps = {
  selectedCategoryId: string;
  onCategorySelect: (categoryId: string) => void;
  categories?: ShopCategory[];
};

function CategoryIcon({ name }: { name: ShopCategoryIcon }) {
  const common = "h-9 w-9 shrink-0 object-contain";
  const src = CATEGORY_ICON_SRC[name];
  if (src) {
    return (
      <Image
        src={src}
        alt=""
        width={36}
        height={36}
        className={common}
        aria-hidden
      />
    );
  }
  // Fallback for icons without a PNG (e.g. Men's wellness / power)
  return (
    <svg viewBox="0 0 48 48" className={common} aria-hidden>
      <circle cx="24" cy="8.8" r="4.6" fill="#111" />
      <path
        fill="#111"
        d="M19.2 15.2c1.5-.5 3.1-.7 4.8-.7s3.3.2 4.8.7c1.8.6 3 2.3 3 4.2v5.2c0 .7-.6 1.3-1.3 1.3h-.6l1.2 13.1c.1.9-.6 1.7-1.5 1.7h-2.2c-.8 0-1.4-.6-1.5-1.3L25 27.4l-.9 11.3c-.1.7-.7 1.3-1.5 1.3h-2.2c-.9 0-1.6-.8-1.5-1.7l1.2-13.1h-.6c-.7 0-1.3-.6-1.3-1.3v-5.2c0-1.9 1.2-3.6 3-4.2Z"
      />
      <path
        fill="var(--accent)"
        stroke="#111"
        strokeWidth="1.4"
        strokeLinejoin="round"
        d="M7 25.2c0-3.4 2.4-5.6 5.2-5.6 1.6 0 2.9.7 3.8 1.8l2.4 3.1c.6.8.3 2-.6 2.4l-3.4 1.5c-1 .4-2.1-.2-2.4-1.2L10.2 22c-.5-1.3-1.6.3-1.8 1.2-.3 1.3-.9 2.8-1.4 2Z"
      />
      <path
        fill="#111"
        d="M8.6 19.4c1.1-1.8 3.2-2.6 5.1-1.9.5.2.8.7.6 1.2l-.8 2.2c-.2.5-.7.8-1.2.6-1.3-.5-2.5.1-3.1 1.1-.3.5-.9.6-1.3.3-.5-.3-.6-.9-.3-1.4.3-.7.6-1.4 1-2.1Z"
      />
      <path
        fill="var(--accent)"
        stroke="#111"
        strokeWidth="1.4"
        strokeLinejoin="round"
        d="M41 25.2c0-3.4-2.4-5.6-5.2-5.6-1.6 0-2.9.7-3.8 1.8l-2.4 3.1c-.6.8-.3 2 .6 2.4l3.4 1.5c1 .4 2.1-.2 2.4-1.2L37.8 22c.5-1.3 1.6.3 1.8 1.2.3 1.3.9 2.8 1.4 2Z"
      />
      <path
        fill="#111"
        d="M39.4 19.4c-1.1-1.8-3.2-2.6-5.1-1.9-.5.2-.8.7-.6 1.2l.8 2.2c.2.5.7.8 1.2.6 1.3-.5 2.5.1 3.1 1.1.3.5.9.6 1.3.3.5-.3.6-.9.3-1.4-.3-.7-.6-1.4-1-2.1Z"
      />
    </svg>
  );
}

export function CategoryCarousel({
  selectedCategoryId,
  onCategorySelect,
  categories = SHOP_CATEGORIES,
}: CategoryCarouselProps) {
  const ref = useRef<HTMLDivElement>(null);

  const scrollByDir = (dir: "left" | "right") => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir === "left" ? -300 : 300, behavior: "smooth" });
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => scrollByDir("left")}
        className="absolute left-0 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-black/10 bg-white text-lg text-black shadow-md transition hover:bg-black/5 sm:-left-2"
        aria-label="Scroll categories left"
      >
        ‹
      </button>
      <button
        type="button"
        onClick={() => scrollByDir("right")}
        className="absolute right-0 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-black/10 bg-white text-lg text-black shadow-md transition hover:bg-black/5 sm:-right-2"
        aria-label="Scroll categories right"
      >
        ›
      </button>

      <div
        ref={ref}
        role="tablist"
        aria-label="Product categories"
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 pl-12 pr-12 pt-1 [-ms-overflow-style:none] [scrollbar-width:none] sm:pl-14 sm:pr-14 [&::-webkit-scrollbar]:hidden"
      >
        {categories.map((c) => {
          const selected = selectedCategoryId === c.id;
          return (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => onCategorySelect(c.id)}
              className={`flex min-w-[220px] shrink-0 snap-start items-center gap-4 rounded-2xl border bg-white p-4 text-left shadow-md transition hover:shadow-lg ${
                selected
                  ? "border-accent ring-2 ring-accent/40"
                  : "border-black/10 hover:border-accent/60"
              }`}
            >
              <CategoryIcon name={c.icon} />
              <div className="min-w-0">
                <p className="font-semibold text-black">{c.label}</p>
                <p className="text-sm text-black/50">{c.countLabel}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

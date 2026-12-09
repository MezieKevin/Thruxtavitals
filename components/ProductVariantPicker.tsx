"use client";

import type { ProductVariant } from "@/lib/productVariants";

export function ProductVariantPicker({
  variants,
  value,
  onChange,
}: {
  variants: ProductVariant[];
  value: Record<string, string>;
  onChange: (next: Record<string, string>) => void;
}) {
  if (variants.length === 0) return null;

  return (
    <div className="space-y-4">
      {variants.map((variant) => (
        <div key={variant.key}>
          <p className="text-sm font-semibold text-black">{variant.label}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {variant.options.map((option) => {
              const selected = value[variant.key] === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => onChange({ ...value, [variant.key]: option })}
                  className={`rounded-full border px-3 py-1.5 text-sm font-semibold soft-press ${
                    selected
                      ? "border-black bg-black text-white"
                      : "border-black/20 bg-white text-black hover:border-black/50"
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

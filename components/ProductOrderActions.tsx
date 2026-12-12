"use client";

import { useMemo, useState } from "react";
import { AddToCartButton } from "@/components/AddToCartButton";
import { ProductVariantPicker } from "@/components/ProductVariantPicker";
import { formatVariantSelection, type ProductVariant } from "@/lib/productVariants";
import { OrderModal, type CheckoutProduct } from "./OrderModal";

type ProductOrderActionsProps = {
  productSlug: string;
  productName: string;
  available: boolean;
  catalog: CheckoutProduct[];
  waNumber: string;
  variants?: ProductVariant[];
};

export function ProductOrderActions({
  productSlug,
  productName,
  available,
  catalog,
  waNumber,
  variants = [],
}: ProductOrderActionsProps) {
  const [open, setOpen] = useState(false);
  const [modalKey, setModalKey] = useState(0);
  const [selection, setSelection] = useState<Record<string, string>>({});
  const [variantError, setVariantError] = useState("");

  const variantLabel = useMemo(() => formatVariantSelection(selection), [selection]);
  const variantsReady =
    variants.length === 0 || variants.every((variant) => Boolean(selection[variant.key]));

  function requireVariants(): boolean {
    if (variantsReady) {
      setVariantError("");
      return true;
    }
    setVariantError("Choose every option before continuing.");
    return false;
  }

  if (!available) {
    return (
      <button
        type="button"
        disabled
        className="inline-flex w-full cursor-not-allowed items-center justify-center rounded-full bg-black/10 px-8 py-4 text-base font-semibold text-black/50 sm:w-auto"
      >
        Out of stock
      </button>
    );
  }

  return (
    <div className="flex w-full flex-col gap-4">
      {variants.length > 0 ? (
        <div>
          <ProductVariantPicker
            variants={variants}
            value={selection}
            onChange={(next) => {
              setSelection(next);
              setVariantError("");
            }}
          />
          {variantError ? <p className="mt-2 text-sm font-medium text-red-600">{variantError}</p> : null}
        </div>
      ) : null}
      <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-start">
        <AddToCartButton
          slug={productSlug}
          available={available}
          className="w-full sm:w-auto sm:min-w-[10rem]"
          onBeforeAdd={() => requireVariants()}
        />
        <button
          type="button"
          onClick={() => {
            if (!requireVariants()) return;
            setModalKey((k) => k + 1);
            setOpen(true);
          }}
          className="inline-flex w-full items-center justify-center rounded-full border-2 border-black bg-white px-8 py-2.5 text-sm font-semibold text-black transition hover:bg-black/5 sm:w-auto"
        >
          Buy now
        </button>
      </div>
      <OrderModal
        key={modalKey}
        productSlug={productSlug}
        productName={productName}
        catalog={catalog}
        waNumber={waNumber}
        open={open}
        onClose={() => setOpen(false)}
        onCancelOrder={() => setOpen(false)}
        primaryVariantLabel={variantLabel}
      />
    </div>
  );
}

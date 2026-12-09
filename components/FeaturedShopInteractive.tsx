"use client";

import { useMemo, useState } from "react";
import { CategoryCarousel } from "@/components/CategoryCarousel";
import { ProductShopCard } from "@/components/ProductShopCard";
import type { CatalogProduct } from "@/lib/catalog";
import { productsForCategory } from "@/lib/shopFilters";
import type { ShopCategory } from "@/lib/shopCategories";

export function FeaturedShopInteractive({
  products,
  categories,
  cms = false,
}: {
  products: CatalogProduct[];
  categories: ShopCategory[];
  cms?: boolean;
}) {
  const [categoryId, setCategoryId] = useState("all");

  const filtered = useMemo(
    () => productsForCategory(categoryId, products),
    [categoryId, products],
  );

  return (
    <>
      <CategoryCarousel
        selectedCategoryId={categoryId}
        onCategorySelect={setCategoryId}
        categories={categories}
      />

      <ul
        className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        aria-live="polite"
        aria-label="Products in selected category"
      >
        {filtered.map((p) => (
          <ProductShopCard
            key={p.slug}
            product={p}
            cms={cms}
            anchorId={
              p.slug === "coq10"
                ? "heart"
                : p.slug === "testosterone-booster-plus"
                  ? "mens-sexual"
                  : undefined
            }
          />
        ))}
      </ul>
    </>
  );
}

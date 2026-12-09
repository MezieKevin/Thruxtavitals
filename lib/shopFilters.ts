import type { Product } from "@/lib/products";

type Categorized = Product & { categoryId?: string | null };

/** Filter catalog products by category id (`all` shows everything). */
export function productsForCategory<T extends Categorized>(categoryId: string, products: T[]): T[] {
  if (categoryId === "all") return products;

  const byId = products.filter((p) => (p.categoryId || "") === categoryId);
  if (byId.length > 0) return byId;

  // Legacy slug fallback while older rows may lack categoryId
  switch (categoryId) {
    case "heart":
      return products.filter((p) => p.slug === "coq10");
    case "vitality":
    case "mens-sexual":
      return products.filter((p) => p.slug === "testosterone-booster-plus");
    default:
      return [];
  }
}

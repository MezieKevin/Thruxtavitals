export type ShopCategoryIcon = "cart" | "heart" | "leaf" | "power";

export type ShopCategory = {
  id: string;
  label: string;
  countLabel: string;
  icon: ShopCategoryIcon;
};

export const CATEGORY_ICON_OPTIONS: { value: ShopCategoryIcon; label: string }[] = [
  { value: "leaf", label: "Leaf / Vitality" },
  { value: "heart", label: "Heart" },
  { value: "power", label: "Strength" },
  { value: "cart", label: "Everything" },
];

/** PNG assets for shop category chips. */
export const CATEGORY_ICON_SRC: Partial<Record<ShopCategoryIcon, string>> = {
  cart: "/images/each-item.png",
  heart: "/images/heart.png",
  leaf: "/images/wellness.png",
};

export function normalizeCategoryIcon(value: string | null | undefined): ShopCategoryIcon {
  if (value === "cart" || value === "heart" || value === "leaf" || value === "power") {
    return value;
  }
  return "leaf";
}

/** Fallback when the database has no categories yet. */
export const SHOP_CATEGORIES: ShopCategory[] = [
  {
    id: "all",
    label: "Everything",
    countLabel: "Both products",
    icon: "cart",
  },
  {
    id: "heart",
    label: "Heart & energy",
    countLabel: "CoQ10",
    icon: "heart",
  },
  {
    id: "vitality",
    label: "Men's vitality",
    countLabel: "Herbal blend",
    icon: "leaf",
  },
  {
    id: "mens-sexual",
    label: "Men's wellness",
    countLabel: "Drive & stamina",
    icon: "power",
  },
];

export function slugifyCategoryLabel(label: string): string {
  const slug = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return slug || "category";
}

import type { Product } from "@/lib/products";
import { PRODUCTS } from "@/lib/products";
import type { Review } from "@/lib/reviews";
import { REVIEWS } from "@/lib/reviews";
import { cache } from "react";
import { prisma } from "@/lib/db";
import { SITE_COPY_DEFAULTS, type SiteCopy, type SiteCopyKey } from "@/lib/siteCopy";
import { unitPriceNgn } from "@/lib/orderPricing";
import {
  SHOP_CATEGORIES,
  normalizeCategoryIcon,
  type ShopCategory,
} from "@/lib/shopCategories";
import { parseProductVariants, type ProductVariant } from "@/lib/productVariants";

export type CatalogProduct = Product & {
  priceNgn: number;
  compareAtNgn: number;
  promoLabel: string;
  stockQty: number;
  available: boolean;
  stockNote: string;
  showOnHome: boolean;
  variants: ProductVariant[];
  categoryId?: string | null;
};

function fromCode(product: Product): CatalogProduct {
  const stockQty = product.stockQty ?? 48;
  return {
    ...product,
    sections: product.sections ?? [],
    priceNgn: unitPriceNgn(product.slug),
    compareAtNgn: product.compareAtNgn ?? 0,
    promoLabel: product.promoLabel ?? "",
    stockQty,
    available: stockQty > 0,
    stockNote: "",
    showOnHome: product.showOnHome !== false,
    variants: product.variants ?? [],
  };
}

function parseJson<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function rowToCatalog(
  row: {
    slug: string;
    name: string;
    subtitle: string;
    brand: string;
    image: string;
    imageAlt: string;
    lifestyleImage?: string;
    specsJson: string;
    benefitsJson: string;
    tagline: string;
    detailIntro: string;
    priceNgn: number;
    compareAtNgn?: number;
    promoLabel?: string;
    stockQty: number;
    available: boolean;
    stockNote: string;
    status?: string;
    showOnHome?: boolean;
    variantsJson?: string;
    categoryId?: string | null;
  },
  fallback?: Product,
): CatalogProduct {
  const stockQty = Math.max(0, row.stockQty);
  const lifestyleImage = (row.lifestyleImage ?? "").trim() || fallback?.lifestyleImage || "";
  const categoryId =
    row.categoryId ||
    (row.slug === "coq10"
      ? "heart"
      : row.slug === "testosterone-booster-plus"
        ? "vitality"
        : null);
  return {
    slug: row.slug,
    name: row.name,
    subtitle: row.subtitle,
    brand: row.brand || fallback?.brand,
    image: row.image || fallback?.image || "/images/CoQ10.jpeg",
    imageAlt: row.imageAlt || fallback?.imageAlt || row.name,
    lifestyleImage: lifestyleImage || undefined,
    specs: parseJson(row.specsJson, fallback?.specs ?? []),
    tagline: row.tagline || fallback?.tagline || "",
    benefits: parseJson(row.benefitsJson, fallback?.benefits ?? []),
    detailIntro: row.detailIntro || fallback?.detailIntro || "",
    sections: fallback?.sections ?? [],
    priceNgn: row.priceNgn,
    compareAtNgn: Math.max(0, row.compareAtNgn ?? fallback?.compareAtNgn ?? 0),
    promoLabel: (row.promoLabel ?? fallback?.promoLabel ?? "").trim(),
    stockQty,
    available: stockQty > 0 && row.available,
    stockNote: row.stockNote,
    showOnHome: row.showOnHome !== false,
    variants: parseProductVariants(row.variantsJson ?? fallback?.variants ?? []),
    categoryId,
  };
}

/** Published products marked to appear on the homepage bestsellers grid. */
export async function getHomepageProducts(): Promise<CatalogProduct[]> {
  const products = await getCatalogProducts();
  return products.filter((product) => product.showOnHome);
}

export async function getCatalogProducts(): Promise<CatalogProduct[]> {
  try {
    const rows = await prisma.product.findMany({ orderBy: { name: "asc" } });
    if (rows.length === 0) return PRODUCTS.map(fromCode);
    const live = rows.filter((row) => (row.status ?? "published") !== "draft");
    return live.map((row) =>
      rowToCatalog(row, PRODUCTS.find((product) => product.slug === row.slug)),
    );
  } catch {
    return PRODUCTS.map(fromCode);
  }
}

/** Admin / cart helpers that need every product, including drafts. */
export async function getAllCatalogProducts(): Promise<CatalogProduct[]> {
  try {
    const rows = await prisma.product.findMany({ orderBy: { name: "asc" } });
    if (rows.length === 0) return PRODUCTS.map(fromCode);
    return rows.map((row) =>
      rowToCatalog(row, PRODUCTS.find((product) => product.slug === row.slug)),
    );
  } catch {
    return PRODUCTS.map(fromCode);
  }
}

export async function getCatalogProduct(slug: string): Promise<CatalogProduct | undefined> {
  const products = await getCatalogProducts();
  return products.find((product) => product.slug === slug);
}

export const getSiteCopy = cache(async function getSiteCopy(): Promise<SiteCopy> {
  const copy: Record<SiteCopyKey, string> = { ...SITE_COPY_DEFAULTS };
  try {
    const rows = await prisma.siteCopy.findMany();
    for (const row of rows) {
      if (row.key in copy) {
        copy[row.key as SiteCopyKey] = row.value;
      }
    }
  } catch {
    return copy;
  }
  return copy;
});

export async function getReviews(): Promise<Review[]> {
  try {
    const rows = await prisma.review.findMany({
      where: { status: "published" },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    });
    return rows.map((row) => ({
      id: row.id,
      productSlug: row.productSlug as Review["productSlug"],
      author: row.author,
      initials: row.initials,
      rating: Math.min(5, Math.max(1, row.rating)) as Review["rating"],
      relativeTime: row.relativeTime,
      body: row.body,
      helpful: row.helpful,
      status: "published" as const,
    }));
  } catch {
    return REVIEWS;
  }
}

export async function getReviewsForProduct(slug: string): Promise<Review[]> {
  const reviews = await getReviews();
  return reviews.filter((review) => review.productSlug === slug);
}

export async function getShopCategories(): Promise<ShopCategory[]> {
  try {
    const [categories, products] = await Promise.all([
      prisma.category.findMany({ orderBy: [{ sortOrder: "asc" }, { label: "asc" }] }),
      getCatalogProducts(),
    ]);
    if (categories.length === 0) {
      return SHOP_CATEGORIES.map((category) => {
        if (category.id === "all") {
          return {
            ...category,
            countLabel:
              products.length === 1
                ? "1 product"
                : `${products.length} products`,
          };
        }
        const count = products.filter((p) => p.categoryId === category.id).length;
        return {
          ...category,
          countLabel: category.countLabel || (count === 1 ? "1 product" : `${count} products`),
        };
      });
    }

    const everythingLabel =
      products.length === 1 ? "1 product" : `${products.length} products`;
    return [
      {
        id: "all",
        label: "Everything",
        countLabel: everythingLabel,
        icon: "cart" as const,
      },
      ...categories.map((category) => {
        const count = products.filter((p) => p.categoryId === category.id).length;
        return {
          id: category.id,
          label: category.label,
          countLabel:
            category.description.trim() ||
            (count === 1 ? "1 product" : `${count} products`),
          icon: normalizeCategoryIcon(category.icon),
        };
      }),
    ];
  } catch {
    return SHOP_CATEGORIES;
  }
}

import { siteUrl } from "@/lib/siteUrl";
import { INSTAGRAM_URL, TIKTOK_URL } from "@/lib/contact";
import { BRAND_LOGO_SRC, BRAND_NAME } from "@/lib/brand";
import type { CatalogProduct } from "@/lib/catalog";

export const SEO_DEFAULT_TITLE =
  "Thruxta Vitals – Trusted Health & Wellness Supplements in Nigeria for Energy, Vitality and Sexual Wellness.";

export const SEO_DEFAULT_DESCRIPTION =
  "Thruxta Vitals is a Nigerian wellness brand offering trusted, health supplements to support natural energy, sexual wellness, libido, reproductive health and overall vitality. We are committed to helping Nigerians live healthier, more energetic and fulfilling lives through quality wellness products.";

export const SEO_KEYWORDS = [
  "Thruxta Vitals",
  "CoQ10 Nigeria",
  "CoQ10 200mg",
  "ubiquinone",
  "testosterone booster Nigeria",
  "men's vitality supplements",
  "heart health supplements",
  "fertility support Nigeria",
  "pay on delivery supplements Lagos",
  "Ashwagandha Shilajit Zinc",
];

export function absoluteUrl(path = "/"): string {
  const base = siteUrl();
  if (!path || path === "/") return base;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

export function absoluteAssetUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return absoluteUrl(path.startsWith("/") ? path : `/${path}`);
}

export function organizationJsonLd(input?: {
  phone?: string;
  email?: string;
  address?: string;
}) {
  const telephone = input?.phone?.trim() || undefined;
  const email = input?.email?.trim() || undefined;
  const street = input?.address?.trim() || undefined;

  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: BRAND_NAME,
    url: absoluteUrl("/"),
    logo: absoluteAssetUrl(BRAND_LOGO_SRC),
    description: SEO_DEFAULT_DESCRIPTION,
    sameAs: [INSTAGRAM_URL, TIKTOK_URL],
    ...(telephone || email || street
      ? {
          contactPoint: {
            "@type": "ContactPoint",
            contactType: "customer service",
            ...(telephone ? { telephone } : {}),
            ...(email ? { email } : {}),
            areaServed: "NG",
            availableLanguage: ["en"],
          },
        }
      : {}),
    ...(street
      ? {
          address: {
            "@type": "PostalAddress",
            streetAddress: street,
            addressLocality: "Lagos",
            addressCountry: "NG",
          },
        }
      : {}),
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: BRAND_NAME,
    url: absoluteUrl("/"),
    description: SEO_DEFAULT_DESCRIPTION,
    publisher: { "@type": "Organization", name: BRAND_NAME },
  };
}

export function breadcrumbJsonLd(
  items: { name: string; path: string }[],
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function productJsonLd(
  product: CatalogProduct,
  reviews?: { rating: number; author: string; body: string }[],
) {
  const inStock = product.available && product.stockQty > 0;
  const hasPromo =
    product.compareAtNgn > 0 && product.compareAtNgn > product.priceNgn;

  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.detailIntro || product.subtitle || product.tagline,
    image: [
      absoluteAssetUrl(product.image),
      ...(product.lifestyleImage
        ? [absoluteAssetUrl(product.lifestyleImage)]
        : []),
    ],
    sku: product.slug,
    brand: {
      "@type": "Brand",
      name: product.brand || BRAND_NAME,
    },
    category: "Dietary Supplements",
    offers: {
      "@type": "Offer",
      url: absoluteUrl(`/order/${product.slug}`),
      priceCurrency: "NGN",
      price: product.priceNgn,
      availability: inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: BRAND_NAME },
      ...(hasPromo
        ? {
            priceValidUntil: new Date(
              Date.now() + 1000 * 60 * 60 * 24 * 30,
            )
              .toISOString()
              .slice(0, 10),
          }
        : {}),
    },
  };

  if (reviews && reviews.length > 0) {
    const avg =
      reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
    data.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: Number(avg.toFixed(1)),
      reviewCount: reviews.length,
      bestRating: 5,
      worstRating: 1,
    };
    data.review = reviews.slice(0, 8).map((r) => ({
      "@type": "Review",
      reviewRating: {
        "@type": "Rating",
        ratingValue: r.rating,
        bestRating: 5,
        worstRating: 1,
      },
      author: { "@type": "Person", name: r.author },
      reviewBody: r.body,
    }));
  }

  return data;
}

export function itemListJsonLd(
  products: CatalogProduct[],
  listName: string,
) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: listName,
    numberOfItems: products.length,
    itemListElement: products.map((product, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: absoluteUrl(`/order/${product.slug}`),
      name: product.name,
    })),
  };
}

import type { CatalogProduct } from "@/lib/catalog";
import type { ShopCategory } from "@/lib/shopCategories";

const STOP = new Set([
  "a",
  "an",
  "and",
  "the",
  "to",
  "for",
  "of",
  "in",
  "on",
  "at",
  "by",
  "or",
  "www",
  "http",
  "https",
  "com",
  "ng",
  "html",
  "php",
  "api",
  "admin",
  "order",
  "orders",
  "shop",
  "page",
  "pages",
  "index",
  "null",
  "undefined",
]);

export type SuggestedPage = {
  href: string;
  label: string;
  hint: string;
};

export function pathTokens(pathname: string): string[] {
  return pathname
    .toLowerCase()
    .split(/[^a-z0-9]+/g)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOP.has(t) && !/^\d+$/.test(t));
}

function scoreText(haystack: string, tokens: string[]): number {
  const hay = haystack.toLowerCase();
  let score = 0;
  for (const token of tokens) {
    if (hay === token) score += 8;
    else if (hay.includes(token)) score += 4;
    else if (token.length >= 4 && hay.includes(token.slice(0, Math.max(3, token.length - 1)))) {
      score += 1;
    }
  }
  return score;
}

export function relatedProducts(
  products: CatalogProduct[],
  pathname: string,
  limit = 3,
): CatalogProduct[] {
  const tokens = pathTokens(pathname);
  if (tokens.length === 0) {
    return products.filter((p) => p.available).slice(0, limit);
  }

  const ranked = products
    .map((product) => {
      const benefitText = (product.benefits || [])
        .map((b) => `${b.title} ${b.description}`)
        .join(" ");
      const blob = [
        product.slug,
        product.name,
        product.subtitle,
        product.tagline,
        product.brand,
        product.categoryId || "",
        benefitText,
      ].join(" ");
      return { product, score: scoreText(blob, tokens) };
    })
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score || a.product.name.localeCompare(b.product.name));

  if (ranked.length >= limit) {
    return ranked.slice(0, limit).map((row) => row.product);
  }

  const picked = new Set(ranked.map((row) => row.product.slug));
  const fillers = products.filter((p) => p.available && !picked.has(p.slug));
  return [...ranked.map((row) => row.product), ...fillers].slice(0, limit);
}

export function relatedPages(
  pathname: string,
  categories: ShopCategory[],
  tokens = pathTokens(pathname),
): SuggestedPage[] {
  const pages: SuggestedPage[] = [
    { href: "/", label: "Home", hint: "Start again from the Thruxta Vitals homepage" },
    { href: "/shop", label: "Shop", hint: "Browse CoQ10 and men’s vitality products" },
  ];

  const joined = tokens.join(" ");
  if (/review|rating|testimon/.test(joined) || /review/i.test(pathname)) {
    pages.push({
      href: "/#reviews",
      label: "Customer reviews",
      hint: "See what buyers say before you order",
    });
  }
  if (/cart|checkout|buy|order/.test(joined) || /cart|checkout/i.test(pathname)) {
    pages.push({
      href: "/shop",
      label: "Ready to order",
      hint: "Pick a product, then checkout from the cart",
    });
  }
  if (/contact|whatsapp|support|help/.test(joined)) {
    pages.push({
      href: "/#site-footer",
      label: "Contact & WhatsApp",
      hint: "Reach us from the footer for order support",
    });
  }

  for (const category of categories) {
    if (category.id === "all") continue;
    if (scoreText(`${category.id} ${category.label}`, tokens) > 0) {
      pages.push({
        href: `/shop#${category.id}`,
        label: category.label,
        hint: "Shop this category",
      });
    }
  }

  const seen = new Set<string>();
  return pages.filter((page) => {
    if (seen.has(page.href)) return false;
    seen.add(page.href);
    return true;
  }).slice(0, 5);
}

export function relatedAdminPages(pathname: string): SuggestedPage[] {
  const tokens = pathTokens(pathname);
  const joined = tokens.join(" ");
  const pages: SuggestedPage[] = [
    { href: "/admin", label: "Orders", hint: "Checkouts and delivery" },
    { href: "/admin/products", label: "Products", hint: "Price and stock" },
    { href: "/admin/reviews", label: "Reviews", hint: "Approve and edit" },
    { href: "/admin/emails", label: "Emails", hint: "Outbox" },
    { href: "/admin/account", label: "Account", hint: "Login, 2FA, integrations" },
    { href: "/admin/copy", label: "Site editor", hint: "Live preview and copy" },
  ];

  const ranked = pages
    .map((page) => ({
      page,
      score:
        scoreText(`${page.href} ${page.label} ${page.hint}`, tokens) +
        (joined && page.href.includes(tokens[0] || "") ? 2 : 0),
    }))
    .sort((a, b) => b.score - a.score || a.page.label.localeCompare(b.page.label));

  const boosted = ranked.filter((row) => row.score > 0).map((row) => row.page);
  if (boosted.length >= 3) return boosted.slice(0, 5);
  const seen = new Set(boosted.map((p) => p.href));
  return [...boosted, ...pages.filter((p) => !seen.has(p.href))].slice(0, 5);
}

export function friendlyAttemptLabel(pathname: string): string {
  const cleaned = pathname.replace(/\/+/g, "/").replace(/\/$/, "") || "/";
  if (cleaned === "/" || cleaned.length > 64) return "that page";
  return cleaned;
}

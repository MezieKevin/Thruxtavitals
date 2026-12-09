import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { PRODUCT_LIMITS, clampText } from "@/lib/fieldLimits";
import { parseProductVariants } from "@/lib/productVariants";
import { guardWrite } from "@/lib/requestGuard";

function text(value: unknown, max = 500): string {
  return typeof value === "string" ? clampText(value.trim(), max) : "";
}

export function slugifyProductName(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, PRODUCT_LIMITS.slug);
  return slug || "product";
}

function specsFrom(value: unknown): string[] {
  const raw =
    Array.isArray(value)
      ? value.map((item) => text(item, PRODUCT_LIMITS.spec)).filter(Boolean)
      : typeof value === "string"
        ? value
            .split("\n")
            .map((line) => clampText(line.trim(), PRODUCT_LIMITS.spec))
            .filter(Boolean)
        : [];
  return raw.slice(0, PRODUCT_LIMITS.specsMax);
}

export async function GET() {
  const products = await prisma.product.findMany({ orderBy: { name: "asc" } });
  return NextResponse.json({ ok: true, products });
}

export async function POST(request: Request) {
  const blocked = await guardWrite(request, "admin");
  if (blocked) return blocked;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const name = text(body.name, PRODUCT_LIMITS.name);
  const slug = slugifyProductName(text(body.slug, PRODUCT_LIMITS.slug) || name);
  const price = Number(body.priceNgn);
  if (!name || !slug) {
    return NextResponse.json({ ok: false, error: "Name is required" }, { status: 400 });
  }
  if (!Number.isFinite(price) || price < 1) {
    return NextResponse.json({ ok: false, error: "Price must be at least 1" }, { status: 400 });
  }
  const compareAt = Math.max(0, Math.round(Number(body.compareAtNgn) || 0));
  if (compareAt > 0 && compareAt <= Math.round(price)) {
    return NextResponse.json(
      { ok: false, error: "Compare-at price must be higher than the sale price" },
      { status: 400 },
    );
  }

  const existing = await prisma.product.findUnique({ where: { slug } });
  if (existing) {
    return NextResponse.json(
      { ok: false, error: "A product with that link already exists" },
      { status: 409 },
    );
  }

  const categoryId = text(body.categoryId, 80);
  if (categoryId) {
    const category = await prisma.category.findUnique({ where: { id: categoryId } });
    if (!category) {
      return NextResponse.json({ ok: false, error: "Category not found" }, { status: 400 });
    }
  }

  const image = text(body.image, PRODUCT_LIMITS.imageUrl) || "/images/CoQ10.jpeg";
  const product = await prisma.product.create({
    data: {
      slug,
      name,
      subtitle: text(body.subtitle, PRODUCT_LIMITS.subtitle),
      brand: text(body.brand, PRODUCT_LIMITS.brand),
      image,
      imageAlt: text(body.imageAlt, PRODUCT_LIMITS.imageAlt) || name,
      lifestyleImage: text(body.lifestyleImage, PRODUCT_LIMITS.imageUrl),
      specsJson: JSON.stringify(specsFrom(body.specs)),
      benefitsJson: "[]",
      tagline: text(body.tagline, PRODUCT_LIMITS.tagline),
      detailIntro: text(body.detailIntro, PRODUCT_LIMITS.detailIntro),
      priceNgn: Math.round(price),
      compareAtNgn: compareAt,
      promoLabel: text(body.promoLabel, PRODUCT_LIMITS.promoLabel),
      stockQty: Math.max(0, Math.round(Number(body.stockQty) || 0)),
      available: Math.max(0, Math.round(Number(body.stockQty) || 0)) > 0,
      stockNote: text(body.stockNote, PRODUCT_LIMITS.stockNote),
      status: text(body.status, 20) === "draft" ? "draft" : "published",
      showOnHome: body.showOnHome !== false,
      variantsJson: JSON.stringify(parseProductVariants(body.variants)),
      categoryId: categoryId || null,
    },
  });
  return NextResponse.json({ ok: true, product });
}

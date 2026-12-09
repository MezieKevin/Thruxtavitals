import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { PRODUCT_LIMITS, clampText } from "@/lib/fieldLimits";
import { parseProductVariants } from "@/lib/productVariants";
import { guardWrite } from "@/lib/requestGuard";

type Params = { params: Promise<{ slug: string }> };

function text(value: unknown, max = 500): string | undefined {
  return typeof value === "string" ? clampText(value.trim(), max) : undefined;
}

export async function DELETE(request: Request, { params }: Params) {
  const blocked = await guardWrite(request, "admin");
  if (blocked) return blocked;
  const { slug } = await params;
  try {
    await prisma.product.delete({ where: { slug } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: "Product not found" }, { status: 404 });
  }
}

export async function PATCH(request: Request, { params }: Params) {
  const blocked = await guardWrite(request, "admin");
  if (blocked) return blocked;
  const { slug } = await params;
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const data: {
    name?: string;
    subtitle?: string;
    tagline?: string;
    detailIntro?: string;
    priceNgn?: number;
    compareAtNgn?: number;
    promoLabel?: string;
    stockQty?: number;
    available?: boolean;
    stockNote?: string;
    image?: string;
    imageAlt?: string;
    lifestyleImage?: string;
    brand?: string;
    specsJson?: string;
    status?: string;
    showOnHome?: boolean;
    variantsJson?: string;
    categoryId?: string | null;
  } = {};

  const name = text(body.name, PRODUCT_LIMITS.name);
  const subtitle = text(body.subtitle, PRODUCT_LIMITS.subtitle);
  const tagline = text(body.tagline, PRODUCT_LIMITS.tagline);
  const detailIntro = text(body.detailIntro, PRODUCT_LIMITS.detailIntro);
  const stockNote = text(body.stockNote, PRODUCT_LIMITS.stockNote);
  const image = text(body.image, PRODUCT_LIMITS.imageUrl);
  const imageAlt = text(body.imageAlt, PRODUCT_LIMITS.imageAlt);
  const lifestyleImage = text(body.lifestyleImage, PRODUCT_LIMITS.imageUrl);
  const brand = text(body.brand, PRODUCT_LIMITS.brand);
  if (name !== undefined) data.name = name;
  if (subtitle !== undefined) data.subtitle = subtitle;
  if (tagline !== undefined) data.tagline = tagline;
  if (detailIntro !== undefined) data.detailIntro = detailIntro;
  if (stockNote !== undefined) data.stockNote = stockNote;
  if (image !== undefined && image) data.image = image;
  if (imageAlt !== undefined) data.imageAlt = imageAlt;
  if (lifestyleImage !== undefined) data.lifestyleImage = lifestyleImage;
  if (brand !== undefined) data.brand = brand;
  if (body.specs !== undefined) {
    const specs = (
      Array.isArray(body.specs)
        ? body.specs.map((item) =>
            typeof item === "string" ? clampText(item.trim(), PRODUCT_LIMITS.spec) : "",
          )
        : typeof body.specs === "string"
          ? body.specs.split("\n").map((line) => clampText(line.trim(), PRODUCT_LIMITS.spec))
          : []
    )
      .filter(Boolean)
      .slice(0, PRODUCT_LIMITS.specsMax);
    data.specsJson = JSON.stringify(specs);
  }
  if (body.stockQty !== undefined) {
    const stockQty = Math.round(Number(body.stockQty));
    if (!Number.isFinite(stockQty) || stockQty < 0) {
      return NextResponse.json({ ok: false, error: "Stock must be 0 or more" }, { status: 400 });
    }
    data.stockQty = stockQty;
    data.available = stockQty > 0;
  } else if (typeof body.available === "boolean") {
    data.available = body.available;
    if (!body.available) data.stockQty = 0;
  }
  if (body.priceNgn !== undefined) {
    const price = Number(body.priceNgn);
    if (!Number.isFinite(price) || price < 1) {
      return NextResponse.json({ ok: false, error: "Price must be at least 1" }, { status: 400 });
    }
    data.priceNgn = Math.round(price);
  }
  if (body.compareAtNgn !== undefined) {
    const compareAt = Math.round(Number(body.compareAtNgn) || 0);
    if (!Number.isFinite(compareAt) || compareAt < 0) {
      return NextResponse.json({ ok: false, error: "Compare-at price is invalid" }, { status: 400 });
    }
    data.compareAtNgn = compareAt;
  }
  if (body.promoLabel !== undefined) {
    data.promoLabel = text(body.promoLabel, PRODUCT_LIMITS.promoLabel) || "";
  }
  if (body.status !== undefined) {
    const status = text(body.status) || "";
    if (!["published", "draft"].includes(status)) {
      return NextResponse.json({ ok: false, error: "Status must be Live or Draft" }, { status: 400 });
    }
    data.status = status;
  }
  if (body.categoryId !== undefined) {
    const categoryId = text(body.categoryId) || "";
    if (!categoryId) {
      data.categoryId = null;
    } else {
      const category = await prisma.category.findUnique({ where: { id: categoryId } });
      if (!category) {
        return NextResponse.json({ ok: false, error: "Category not found" }, { status: 400 });
      }
      data.categoryId = categoryId;
    }
  }
  if (body.showOnHome !== undefined) {
    data.showOnHome = Boolean(body.showOnHome);
  }
  if (body.variants !== undefined) {
    data.variantsJson = JSON.stringify(parseProductVariants(body.variants));
  }

  try {
    const existing = await prisma.product.findUnique({ where: { slug } });
    if (!existing) {
      return NextResponse.json({ ok: false, error: "Product not found" }, { status: 404 });
    }
    const nextPrice = data.priceNgn ?? existing.priceNgn;
    const nextCompare = data.compareAtNgn ?? existing.compareAtNgn;
    if (nextCompare > 0 && nextCompare <= nextPrice) {
      return NextResponse.json(
        { ok: false, error: "Compare-at price must be higher than the sale price" },
        { status: 400 },
      );
    }
    const product = await prisma.product.update({ where: { slug }, data });
    return NextResponse.json({ ok: true, product });
  } catch {
    return NextResponse.json({ ok: false, error: "Product not found" }, { status: 404 });
  }
}

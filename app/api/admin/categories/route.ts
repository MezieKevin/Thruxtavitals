import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { PRODUCT_LIMITS, clampText } from "@/lib/fieldLimits";
import { guardWrite } from "@/lib/requestGuard";
import {
  normalizeCategoryIcon,
  slugifyCategoryLabel,
  type ShopCategoryIcon,
} from "@/lib/shopCategories";

function text(value: unknown, max = 200): string {
  return typeof value === "string" ? clampText(value.trim(), max) : "";
}

export async function GET() {
  const categories = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { label: "asc" }],
    include: { _count: { select: { products: true } } },
  });
  return NextResponse.json({ ok: true, categories });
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

  const label = text(body.label, PRODUCT_LIMITS.categoryLabel);
  if (!label) {
    return NextResponse.json({ ok: false, error: "Category name is required" }, { status: 400 });
  }

  const requestedId = slugifyCategoryLabel(text(body.id, 60) || label);
  let id = requestedId;
  let suffix = 2;
  while (await prisma.category.findUnique({ where: { id } })) {
    id = `${requestedId}-${suffix}`;
    suffix += 1;
  }

  const maxSort = await prisma.category.aggregate({ _max: { sortOrder: true } });
  const icon = normalizeCategoryIcon(text(body.icon, 40)) as ShopCategoryIcon;

  const category = await prisma.category.create({
    data: {
      id,
      label,
      description: text(body.description, PRODUCT_LIMITS.categoryDescription),
      icon,
      sortOrder: (maxSort._max.sortOrder ?? 0) + 1,
    },
  });

  return NextResponse.json({ ok: true, category });
}

import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/ProductForm";
import { prisma } from "@/lib/db";
import { parseProductVariants } from "@/lib/productVariants";

type Props = { params: Promise<{ slug: string }> };

function specsList(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return parsed.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
    }
  } catch {
    return [];
  }
  return [];
}

export default async function EditProductPage({ params }: Props) {
  const { slug } = await params;
  const [product, categories] = await Promise.all([
    prisma.product.findUnique({ where: { slug } }),
    prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { label: "asc" }],
      select: { id: true, label: true, description: true, icon: true },
    }),
  ]);
  if (!product) notFound();

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Edit product</h1>
      <ProductForm
        mode="edit"
        categories={categories}
        product={{
          slug: product.slug,
          name: product.name,
          subtitle: product.subtitle,
          brand: product.brand,
          tagline: product.tagline,
          detailIntro: product.detailIntro,
          priceNgn: product.priceNgn,
          compareAtNgn: product.compareAtNgn ?? 0,
          promoLabel: product.promoLabel ?? "",
          stockQty: product.stockQty,
          available: product.available,
          status: product.status === "draft" ? "draft" : "published",
          stockNote: product.stockNote,
          image: product.image,
          imageAlt: product.imageAlt,
          lifestyleImage: product.lifestyleImage || "",
          specs: specsList(product.specsJson),
          categoryId: product.categoryId || "",
          showOnHome: product.showOnHome !== false,
          variants: parseProductVariants(product.variantsJson),
        }}
      />
    </div>
  );
}

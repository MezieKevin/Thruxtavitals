import { ProductForm } from "@/components/admin/ProductForm";
import { prisma } from "@/lib/db";

export default async function NewProductPage() {
  const categories = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { label: "asc" }],
    select: { id: true, label: true, description: true, icon: true },
  });

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Add product</h1>
      <ProductForm
        mode="create"
        categories={categories}
        product={{
          slug: "",
          name: "",
          subtitle: "",
          brand: "",
          tagline: "",
          detailIntro: "",
          priceNgn: 0,
          compareAtNgn: 0,
          promoLabel: "",
          stockQty: 1,
          available: true,
          status: "published",
          stockNote: "",
          image: "",
          imageAlt: "",
          lifestyleImage: "",
          specs: [],
          categoryId: "",
          showOnHome: true,
          variants: [],
        }}
      />
    </div>
  );
}

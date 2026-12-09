import { redirect } from "next/navigation";
import { ReviewForm } from "@/components/admin/ReviewForm";
import { prisma } from "@/lib/db";
import { MAX_REVIEWS } from "@/lib/reviews";

export default async function NewReviewPage() {
  const count = await prisma.review.count({ where: { status: "published" } });
  if (count >= MAX_REVIEWS) redirect("/admin/reviews");

  const products = await prisma.product.findMany({
    orderBy: { name: "asc" },
    select: { slug: true, name: true },
  });

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Add review</h1>
      <ReviewForm
        mode="create"
        products={products}
        review={{
          id: "",
          author: "",
          body: "",
          productSlug: products[0]?.slug ?? "",
          relativeTime: "Just now",
          rating: 5,
          status: "published",
        }}
      />
    </div>
  );
}

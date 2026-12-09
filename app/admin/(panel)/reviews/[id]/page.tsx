import { notFound } from "next/navigation";
import { ReviewForm } from "@/components/admin/ReviewForm";
import { prisma } from "@/lib/db";

type Props = { params: Promise<{ id: string }> };

export default async function EditReviewPage({ params }: Props) {
  const { id } = await params;
  const [review, products] = await Promise.all([
    prisma.review.findUnique({ where: { id } }),
    prisma.product.findMany({ orderBy: { name: "asc" }, select: { slug: true, name: true } }),
  ]);
  if (!review) notFound();

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Edit review</h1>
      <ReviewForm
        mode="edit"
        products={products}
        review={{
          id: review.id,
          author: review.author,
          body: review.body,
          productSlug: review.productSlug,
          relativeTime: review.relativeTime,
          rating: Math.min(5, Math.max(1, review.rating)),
          status:
            review.status === "pending" || review.status === "draft"
              ? review.status
              : "published",
        }}
      />
    </div>
  );
}

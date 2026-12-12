import Link from "next/link";
import { AdminCardLink, AdminTableRow } from "@/components/admin/AdminTableRow";
import { ReviewModeration } from "@/components/admin/ReviewModeration";
import { StarRating } from "@/components/StarRating";
import { prisma } from "@/lib/db";
import { MAX_REVIEWS } from "@/lib/reviews";

function excerpt(body: string): string {
  const clean = body.replace(/\s+/g, " ").trim();
  return clean.length > 120 ? `${clean.slice(0, 117)}...` : clean;
}

function statusTone(status: string) {
  if (status === "published") return "bg-lime-100 text-lime-950";
  if (status === "pending") return "bg-amber-50 text-amber-900";
  return "bg-amber-50 text-amber-900";
}

function statusLabel(status: string) {
  if (status === "published") return "Live";
  if (status === "pending") return "Pending";
  return "Draft";
}

export default async function AdminReviewsPage() {
  const [reviews, products] = await Promise.all([
    prisma.review.findMany({ orderBy: [{ createdAt: "desc" }, { id: "asc" }] }),
    prisma.product.findMany({ orderBy: { name: "asc" }, select: { slug: true, name: true } }),
  ]);
  const productName = new Map(products.map((product) => [product.slug, product.name]));
  const liveCount = reviews.filter((review) => review.status === "published").length;
  const awaitingCount = reviews.filter(
    (review) => review.status === "draft" || review.status === "pending",
  ).length;
  const atCap = liveCount >= MAX_REVIEWS;
  const sorted = [...reviews].sort((a, b) => {
    const rank = (status: string) =>
      status === "pending" ? 0 : status === "draft" ? 1 : 2;
    const byStatus = rank(a.status) - rank(b.status);
    if (byStatus !== 0) return byStatus;
    return b.createdAt.getTime() - a.createdAt.getTime();
  });

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Reviews</h1>
          <p className="mt-1 text-sm text-zinc-500">
            {liveCount} live of {MAX_REVIEWS}
            {awaitingCount ? ` · ${awaitingCount} waiting for approval` : ""}. Customer
            submissions stay in draft until you push them live.
          </p>
        </div>
        {atCap ? (
          <p className="text-sm font-medium text-zinc-500">Delete a live review to add another.</p>
        ) : (
          <Link
            href="/admin/reviews/new"
            className="rounded-lg bg-zinc-950 px-4 py-2.5 text-sm font-semibold text-white soft-press"
          >
            Add review
          </Link>
        )}
      </div>

      {reviews.length === 0 ? (
        <p className="mt-8 rounded-xl border border-dashed border-zinc-300 bg-white px-4 py-10 text-sm text-zinc-500">
          No reviews yet.
        </p>
      ) : (
        <>
          <div className="mt-6 space-y-3 md:hidden">
            {sorted.map((review) => (
              <AdminCardLink
                key={review.id}
                href={`/admin/reviews/${review.id}`}
                className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{review.author}</p>
                    <div className="mt-0.5">
                      <StarRating rating={review.rating} />
                    </div>
                    <p className="text-xs text-zinc-500">
                      {productName.get(review.productSlug) ?? review.productSlug}
                    </p>
                  </div>
                  <span
                    className={`inline-flex shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${statusTone(review.status)}`}
                  >
                    {statusLabel(review.status)}
                  </span>
                </div>
                <p className="mt-3 text-sm text-zinc-700">{excerpt(review.body)}</p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <ReviewModeration reviewId={review.id} status={review.status} />
                  <Link
                    href={`/admin/reviews/${review.id}`}
                    className="inline-flex rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-semibold"
                  >
                    Edit
                  </Link>
                </div>
              </AdminCardLink>
            ))}
          </div>
          <div className="mt-6 hidden overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm md:block">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Review</th>
                  <th className="px-4 py-3 font-semibold">Product</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Action</th>
                  <th className="px-4 py-3 font-semibold" />
                </tr>
              </thead>
              <tbody>
                {sorted.map((review) => (
                  <AdminTableRow key={review.id} href={`/admin/reviews/${review.id}`}>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{review.author}</p>
                      <div className="mt-0.5">
                        <StarRating rating={review.rating} />
                      </div>
                      <p className="max-w-md text-xs text-zinc-500">{excerpt(review.body)}</p>
                    </td>
                    <td className="px-4 py-3">
                      {productName.get(review.productSlug) ?? review.productSlug}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusTone(review.status)}`}
                      >
                        {statusLabel(review.status)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <ReviewModeration reviewId={review.id} status={review.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/reviews/${review.id}`}
                        className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-semibold"
                      >
                        Edit
                      </Link>
                    </td>
                  </AdminTableRow>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

import Link from "next/link";
import { AdminCardLink, AdminTableRow } from "@/components/admin/AdminTableRow";
import { ProductVisibility } from "@/components/admin/ProductVisibility";
import { prisma } from "@/lib/db";
import { formatNgn } from "@/lib/orderPricing";

function statusTone(status: string) {
  return status === "draft" ? "bg-zinc-100 text-zinc-600" : "bg-lime-100 text-lime-950";
}

function statusLabel(status: string) {
  return status === "draft" ? "Draft" : "Live";
}

export default async function AdminProductsPage() {
  const products = await prisma.product.findMany({ orderBy: { name: "asc" } });

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Products</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Move a product to draft to hide it from the shop. Out of stock items stay visible but cannot be ordered.
          </p>
        </div>
        <Link
          href="/admin/products/new"
          className="rounded-lg bg-zinc-950 px-4 py-2.5 text-sm font-semibold text-white"
        >
          Add product
        </Link>
      </div>

      {products.length === 0 ? (
        <p className="mt-8 rounded-xl border border-dashed border-zinc-300 bg-white px-4 py-10 text-sm text-zinc-500">
          No products yet.
        </p>
      ) : (
        <>
          <div className="mt-6 space-y-3 md:hidden">
            {products.map((product) => (
              <AdminCardLink
                key={product.slug}
                href={`/admin/products/${product.slug}`}
                className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{product.name}</p>
                    <p className="text-xs text-zinc-500">{product.subtitle || product.slug}</p>
                  </div>
                  <span
                    className={`inline-flex shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${statusTone(product.status)}`}
                  >
                    {statusLabel(product.status)}
                  </span>
                </div>
                <p className="mt-3 text-sm font-medium">{formatNgn(product.priceNgn)}</p>
                <p className="mt-1 text-xs text-zinc-500">
                  {product.stockQty > 0 ? `${product.stockQty} in stock` : "Out of stock"}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <ProductVisibility slug={product.slug} status={product.status} />
                  <Link
                    href={`/admin/products/${product.slug}`}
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
                  <th className="px-4 py-3 font-semibold">Product</th>
                  <th className="px-4 py-3 font-semibold">Price</th>
                  <th className="px-4 py-3 font-semibold">Stock</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Action</th>
                  <th className="px-4 py-3 font-semibold" />
                </tr>
              </thead>
              <tbody>
                {products.map((product) => (
                  <AdminTableRow key={product.slug} href={`/admin/products/${product.slug}`}>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{product.name}</p>
                      <p className="text-xs text-zinc-500">{product.subtitle || product.slug}</p>
                    </td>
                    <td className="px-4 py-3">{formatNgn(product.priceNgn)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                          product.stockQty > 0 ? "bg-lime-100 text-lime-950" : "bg-zinc-100 text-zinc-600"
                        }`}
                      >
                        {product.stockQty > 0 ? `${product.stockQty} in stock` : "Out of stock"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusTone(product.status)}`}
                      >
                        {statusLabel(product.status)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <ProductVisibility slug={product.slug} status={product.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/products/${product.slug}`}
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

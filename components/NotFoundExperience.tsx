import Link from "next/link";
import { GoBackButton } from "@/components/GoBackButton";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteImage } from "@/components/SiteImage";
import { getCatalogProducts, getShopCategories } from "@/lib/catalog";
import { IMAGE_WIDTH } from "@/lib/imageUrl";
import {
  friendlyAttemptLabel,
  relatedPages,
  relatedProducts,
} from "@/lib/notFoundSuggestions";

export async function NotFoundExperience({
  pathname,
  title = "We couldn’t get you here",
  detail,
}: {
  pathname: string;
  title?: string;
  detail?: string;
}) {
  const [products, categories] = await Promise.all([
    getCatalogProducts(),
    getShopCategories(),
  ]);
  const attempt = friendlyAttemptLabel(pathname);
  const suggestions = relatedProducts(products, pathname, 3);
  const pages = relatedPages(pathname, categories);
  const intro =
    detail ||
    (attempt === "that page"
      ? "That link is missing or moved. Head home, go back, or try one of these related spots."
      : `We looked for ${attempt}, but nothing matched. Go back, open the homepage, or try a related page or product below.`);

  return (
    <div className="flex min-h-full flex-col bg-background">
      <SiteHeader />
      <main className="flex-1">
        <section className="relative overflow-hidden border-b border-black/10 bg-black px-4 py-16 text-white sm:px-6 sm:py-20">
          <div
            className="pointer-events-none absolute -right-16 top-0 h-64 w-64 rounded-full bg-accent/25 blur-3xl"
            aria-hidden
          />
          <div
            className="pointer-events-none absolute -left-10 bottom-0 h-48 w-48 rounded-full bg-white/10 blur-3xl"
            aria-hidden
          />
          <div className="relative mx-auto max-w-3xl soft-page-in">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-accent">404</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/70 sm:text-base">
              {intro}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <GoBackButton className="rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20" />
              <Link
                href="/"
                className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-black transition hover:brightness-95"
              >
                Homepage
              </Link>
              <Link
                href="/shop"
                className="rounded-full border border-white/25 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Browse shop
              </Link>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
          <h2 className="text-lg font-semibold tracking-tight text-black">Related pages</h2>
          <p className="mt-1 text-sm text-black/55">
            Picked from what you were trying to open.
          </p>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {pages.map((page) => (
              <li key={page.href}>
                <Link
                  href={page.href}
                  className="block rounded-2xl border border-black/10 bg-white px-4 py-4 transition hover:border-black/25 hover:bg-black/[0.02]"
                >
                  <span className="text-sm font-semibold text-black">{page.label}</span>
                  <span className="mt-1 block text-xs leading-relaxed text-black/55">
                    {page.hint}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {suggestions.length > 0 ? (
          <section className="border-t border-black/10 bg-black/[0.02] px-4 py-12 sm:px-6 sm:py-14">
            <div className="mx-auto max-w-6xl">
              <h2 className="text-lg font-semibold tracking-tight text-black">
                Products you might mean
              </h2>
              <p className="mt-1 text-sm text-black/55">
                Close matches from your link, or bestsellers if we had no clear match.
              </p>
              <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {suggestions.map((product) => (
                  <li key={product.slug}>
                    <Link
                      href={`/order/${product.slug}`}
                      className="flex gap-4 rounded-2xl border border-black/10 bg-white p-3 transition hover:border-black/25"
                    >
                      <SiteImage
                        src={product.image}
                        alt={product.imageAlt || product.name}
                        width={IMAGE_WIDTH.thumb}
                        height={IMAGE_WIDTH.thumb}
                        className="h-20 w-20 shrink-0 rounded-xl object-cover"
                      />
                      <span className="min-w-0 self-center">
                        <span className="block text-sm font-semibold text-black">
                          {product.name}
                        </span>
                        <span className="mt-1 block line-clamp-2 text-xs text-black/55">
                          {product.subtitle || product.tagline}
                        </span>
                        <span className="mt-2 inline-block text-xs font-semibold text-black underline decoration-accent decoration-2 underline-offset-4">
                          View product
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ) : null}
      </main>
      <SiteFooter />
    </div>
  );
}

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
import { productPriceView } from "@/lib/productPricing";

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
  const heroProduct = suggestions[0];
  const heroImage =
    heroProduct?.lifestyleImage || heroProduct?.image || "/images/home-hero.png";
  const intro =
    detail ||
    (attempt === "that page"
      ? "That link is missing or moved. Head home, go back, or try a related spot below."
      : `We looked for ${attempt}, but nothing matched. Go back, open the shop, or try something close to what you wanted.`);

  return (
    <div className="flex min-h-full flex-col bg-background">
      <SiteHeader />
      <main className="flex-1">
        <section className="relative isolate min-h-[min(72vh,40rem)] overflow-hidden bg-black text-white">
          <SiteImage
            src={heroImage}
            alt=""
            fill
            priority
            sizes="100vw"
            deliveryWidth={IMAGE_WIDTH.hero}
            className="hero-media object-cover opacity-45"
          />
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black via-black/85 to-black/40"
            aria-hidden
          />
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/50"
            aria-hidden
          />
          <div
            className="pointer-events-none absolute -left-24 top-16 h-72 w-72 rounded-full bg-accent/25 blur-3xl"
            aria-hidden
          />
          <div
            className="pointer-events-none absolute -right-20 bottom-10 h-80 w-80 rounded-full bg-accent/15 blur-3xl"
            aria-hidden
          />
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/60 to-transparent"
            aria-hidden
          />

          <div className="relative mx-auto flex min-h-[min(72vh,40rem)] max-w-6xl flex-col justify-end px-4 pb-14 pt-24 sm:px-6 sm:pb-16 sm:pt-28">
            <p className="hero-copy-in text-2xl font-semibold tracking-tight sm:text-3xl">
              Thruxta <span className="text-accent">Vitals</span>
            </p>
            <p className="hero-copy-in mt-5 text-xs font-semibold uppercase tracking-[0.28em] text-accent">
              404 · Path missing
            </p>
            <h1 className="hero-copy-in mt-3 max-w-2xl text-[1.9rem] font-semibold leading-[1.12] tracking-tight sm:text-4xl sm:leading-[1.08]">
              {title}
            </h1>
            <p className="hero-copy-in mt-4 max-w-xl text-base leading-relaxed text-white/75 sm:text-lg">
              {intro}
            </p>
            <div className="hero-copy-in mt-8 flex flex-wrap gap-3">
              <GoBackButton className="rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20" />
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

        <section className="border-b border-black/10 bg-[var(--band-bestsellers)] px-4 py-12 text-white sm:px-6 sm:py-14">
          <div className="mx-auto max-w-6xl">
            <h2 className="text-lg font-semibold tracking-tight sm:text-xl">Related pages</h2>
            <p className="mt-1 text-sm text-white/55">
              Picked from what you were trying to open.
            </p>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {pages.map((page) => (
                <li key={page.href}>
                  <Link
                    href={page.href}
                    className="group block rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-4 transition hover:border-accent/50 hover:bg-white/[0.08]"
                  >
                    <span className="text-sm font-semibold text-white group-hover:text-accent">
                      {page.label}
                    </span>
                    <span className="mt-1 block text-xs leading-relaxed text-white/55">
                      {page.hint}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {suggestions.length > 0 ? (
          <section className="relative overflow-hidden px-4 py-14 sm:px-6 sm:py-16">
            <div
              className="pointer-events-none absolute -right-24 top-0 h-64 w-64 rounded-full bg-accent/20 blur-3xl"
              aria-hidden
            />
            <div className="relative mx-auto max-w-6xl">
              <h2 className="text-lg font-semibold tracking-tight text-black sm:text-xl">
                Products you might mean
              </h2>
              <p className="mt-1 text-sm text-black/55">
                Close matches from your link, or shop favourites if we had no clear match.
              </p>
              <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {suggestions.map((product) => {
                  const pricing = productPriceView(product);
                  return (
                    <li key={product.slug}>
                      <Link
                        href={`/order/${product.slug}`}
                        className="group flex h-full flex-col overflow-hidden rounded-3xl border border-black/10 bg-white transition hover:border-black/25"
                      >
                        <div className="relative aspect-[4/3] overflow-hidden bg-zinc-100">
                          <SiteImage
                            src={product.image}
                            alt={product.imageAlt || product.name}
                            fill
                            sizes="(max-width: 640px) 100vw, 33vw"
                            deliveryWidth={IMAGE_WIDTH.card}
                            className="object-cover transition duration-500 group-hover:scale-[1.03]"
                          />
                          <div
                            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 to-transparent opacity-80"
                            aria-hidden
                          />
                        </div>
                        <span className="flex flex-1 flex-col p-4">
                          <span className="text-base font-semibold text-black">{product.name}</span>
                          <span className="mt-1 line-clamp-2 text-sm text-black/55">
                            {product.subtitle || product.tagline}
                          </span>
                          <span className="mt-4 flex items-center justify-between gap-3">
                            <span className="text-sm font-semibold text-black">
                              {pricing.priceLabel}
                            </span>
                            <span className="text-xs font-semibold text-black underline decoration-accent decoration-2 underline-offset-4">
                              View product
                            </span>
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        ) : null}
      </main>
      <SiteFooter />
    </div>
  );
}

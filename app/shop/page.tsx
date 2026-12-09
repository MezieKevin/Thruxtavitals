import type { Metadata } from "next";
import { ClosingPitchSection } from "@/components/ClosingPitchSection";
import { CmsImage } from "@/components/CmsImage";
import { CmsText } from "@/components/CmsText";
import { DismissiblePromoGif } from "@/components/DismissiblePromoGif";
import { JsonLd } from "@/components/JsonLd";
import { ReviewsSection } from "@/components/ReviewsSection";
import { ShopProductGrid } from "@/components/ShopProductGrid";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getCatalogProducts, getReviews, getShopCategories } from "@/lib/catalog";
import { isCmsPreview } from "@/lib/cms";
import { absoluteUrl, breadcrumbJsonLd, itemListJsonLd } from "@/lib/seo";

const SHOP_DESCRIPTION =
  "Shop CoQ10 200mg and Testosterone Booster Plus at Thruxta Vitals. Clear doses, pay on delivery, WhatsApp support 24/7, and fast delivery across Nigeria.";

export const metadata: Metadata = {
  title: "Shop CoQ10 & Men's Vitality",
  description: SHOP_DESCRIPTION,
  alternates: { canonical: absoluteUrl("/shop") },
  openGraph: {
    title: "Shop CoQ10 & Men's Vitality | Thruxta Vitals",
    description: SHOP_DESCRIPTION,
    url: absoluteUrl("/shop"),
  },
};

export const dynamic = "force-dynamic";

export default async function ShopPage() {
  const [products, reviews, cms, categories] = await Promise.all([
    getCatalogProducts(),
    getReviews(),
    isCmsPreview(),
    getShopCategories(),
  ]);
  return (
    <div className="flex min-h-full flex-col bg-background">
      <JsonLd data={itemListJsonLd(products, "Thruxta Vitals shop")} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Shop", path: "/shop" },
        ])}
      />
      <SiteHeader />
      <main className="flex-1">
        <section className="relative overflow-hidden border-b border-black/10 bg-black px-4 py-14 text-white soft-page-in sm:px-6 sm:py-20">
          <div
            className="pointer-events-none absolute -left-20 top-10 h-72 w-72 rounded-full bg-[#c9fa49]/20 blur-3xl"
            aria-hidden
          />
          <div
            className="pointer-events-none absolute -right-16 bottom-0 h-80 w-80 rounded-full bg-[#c9fa49]/15 blur-3xl"
            aria-hidden
          />
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#c9fa49]/50 to-transparent"
            aria-hidden
          />

          <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:gap-12 xl:gap-16">
            <div className="order-2 lg:order-1">
              <p className="hero-copy-in text-2xl font-semibold tracking-tight sm:text-3xl">
                Thruxta <span className="text-[#c9fa49]">Vitals</span>
              </p>
              <CmsText
                id="shopEyebrow"
                as="p"
                className="hero-copy-in mt-4 text-xs font-medium uppercase tracking-[0.22em] text-[#c9fa49] sm:text-sm"
              />
              <CmsText
                id="shopHeadline"
                as="h1"
                className="hero-copy-in mt-3 max-w-xl text-[1.9rem] font-semibold leading-[1.12] tracking-tight sm:text-4xl sm:leading-[1.08]"
              />
              <CmsText
                id="shopBody"
                as="p"
                className="hero-copy-in mt-5 max-w-lg text-base leading-relaxed text-white/75 sm:text-lg"
              />
              <ul className="hero-copy-in mt-8 flex flex-col gap-3 text-sm font-medium text-white sm:flex-row sm:flex-wrap sm:gap-x-7 sm:gap-y-3">
                <li className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#c9fa49] text-black">
                    <svg
                      viewBox="0 0 24 24"
                      className="h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden
                    >
                      <rect x="2.5" y="6" width="19" height="12" rx="2" />
                      <circle cx="12" cy="12" r="2.25" />
                      <path d="M6 9.5h.01M18 14.5h.01" />
                    </svg>
                  </span>
                  <CmsText id="shopPay" />
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#c9fa49] text-black">
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.435 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
                    </svg>
                  </span>
                  <CmsText id="shopWhatsapp" />
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#c9fa49] text-black">
                    <svg
                      viewBox="0 0 24 24"
                      className="h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden
                    >
                      <path d="M3 7.5h11v8.5H3z" />
                      <path d="M14 11h3.2L20 13.8V16h-6" />
                      <circle cx="7" cy="17.25" r="1.35" />
                      <circle cx="16.75" cy="17.25" r="1.35" />
                    </svg>
                  </span>
                  <CmsText id="shopDelivery" />
                </li>
              </ul>
              <a
                href="#shop-products"
                className="hero-copy-in mt-9 inline-flex items-center justify-center rounded-full bg-[#c9fa49] px-8 py-3.5 text-base font-semibold text-black soft-press transition hover:brightness-95 sm:py-4"
              >
                <CmsText id="shopCta" />
              </a>
            </div>

            <div className="order-1 lg:order-2">
              <div className="hero-media relative mx-auto w-full max-w-xl lg:max-w-none">
                <div
                  className="absolute -inset-4 rounded-[2rem] bg-[#c9fa49]/30 blur-2xl sm:-inset-5"
                  aria-hidden
                />
                <div
                  className="absolute -right-4 top-8 hidden h-[86%] w-[94%] rounded-[1.75rem] bg-[#c9fa49] sm:block lg:-right-5 lg:top-10"
                  aria-hidden
                />
                <div
                  className="absolute -left-3 bottom-14 hidden h-28 w-28 rounded-full border border-[#c9fa49]/45 bg-[#c9fa49]/15 sm:block"
                  aria-hidden
                />
                <div className="relative overflow-hidden rounded-[1.6rem] border-2 border-white/30 bg-zinc-900 shadow-[0_28px_70px_rgba(0,0,0,0.5)]">
                  <div className="relative aspect-[4/5] sm:aspect-[5/6] lg:min-h-[34rem] lg:aspect-auto">
                    <CmsImage
                      id="shopHeroImage"
                      alt="Couple resting on a lime-green bedsheet"
                      fill
                      priority
                      sizes="(max-width: 1024px) 92vw, 48vw"
                      className="object-cover object-[center_28%]"
                    />
                    <div
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent"
                      aria-hidden
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="border-b border-black/10 bg-band-promo px-4 py-6 sm:px-6 sm:py-8">
          <div className="mx-auto max-w-6xl">
            <DismissiblePromoGif variant="inline" />
          </div>
        </div>

        <section id="shop-products" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-14 sm:px-6">
          <ShopProductGrid products={products} categories={categories} cms={cms} />
        </section>

        <ReviewsSection reviews={reviews} products={products} titleKey="reviewsShopTitle" />

        <ClosingPitchSection />
      </main>
      <SiteFooter />
    </div>
  );
}

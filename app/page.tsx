import type { Metadata } from "next";
import Link from "next/link";
import { ClosingPitchSection } from "@/components/ClosingPitchSection";
import { CmsImage } from "@/components/CmsImage";
import { CmsText } from "@/components/CmsText";
import { DismissiblePromoGif } from "@/components/DismissiblePromoGif";
import { FeaturedShopSection } from "@/components/FeaturedShopSection";
import { JsonLd } from "@/components/JsonLd";
import { OurSupplementsSection } from "@/components/OurSupplementsSection";
import { ReviewsSection } from "@/components/ReviewsSection";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { SoftReveal } from "@/components/SoftReveal";
import { getCatalogProducts, getHomepageProducts, getReviews } from "@/lib/catalog";
import { isCmsPreview } from "@/lib/cms";
import {
  SEO_DEFAULT_DESCRIPTION,
  absoluteUrl,
  breadcrumbJsonLd,
  itemListJsonLd,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    absolute: "Thruxta Vitals | CoQ10 & Men's Vitality Supplements Nigeria",
  },
  description: SEO_DEFAULT_DESCRIPTION,
  alternates: { canonical: absoluteUrl("/") },
  openGraph: {
    title: "Thruxta Vitals | CoQ10 & Men's Vitality Supplements Nigeria",
    description: SEO_DEFAULT_DESCRIPTION,
    url: absoluteUrl("/"),
  },
};

export default async function Home() {
  const [products, homepageProducts, reviews, cms] = await Promise.all([
    getCatalogProducts(),
    getHomepageProducts(),
    getReviews(),
    isCmsPreview(),
  ]);

  return (
    <div className="flex min-h-full flex-col bg-background">
      <JsonLd data={itemListJsonLd(homepageProducts, "Thruxta Vitals bestsellers")} />
      <JsonLd
        data={breadcrumbJsonLd([{ name: "Home", path: "/" }])}
      />
      <SiteHeader />
      <main className="flex-1">
        <section className="relative overflow-hidden bg-black px-4 py-16 text-white soft-page-in sm:px-6 sm:py-20 lg:py-24">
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
                id="heroEyebrow"
                as="p"
                className="hero-copy-in mt-4 text-xs font-medium uppercase tracking-[0.22em] text-[#c9fa49] sm:text-sm"
              />
              <CmsText
                id="heroHeadline"
                as="h1"
                className="hero-copy-in mt-3 max-w-xl text-[1.9rem] font-semibold leading-[1.12] tracking-tight sm:text-5xl sm:leading-[1.08]"
              />
              <CmsText
                id="heroBody"
                as="p"
                className="hero-copy-in mt-5 max-w-lg text-base leading-relaxed text-white/75 sm:mt-6 sm:text-lg"
              />

              <ul className="hero-copy-in mt-8 flex flex-col gap-3 text-sm font-medium text-white sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-7 sm:gap-y-3">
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
                  <CmsText id="heroPay" />
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#c9fa49] text-black">
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.435 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
                    </svg>
                  </span>
                  <CmsText id="heroWhatsapp" />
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
                  <CmsText id="heroDelivery" />
                </li>
              </ul>

              <div className="hero-copy-in mt-9 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
                <Link
                  href="/shop"
                  className="inline-flex items-center justify-center rounded-full bg-[#c9fa49] px-8 py-3.5 text-base font-semibold text-black soft-press transition hover:brightness-95 sm:py-4"
                >
                  <CmsText id="heroShopCta" />
                </Link>
                <a
                  href="#featured-shop"
                  className="inline-flex items-center justify-center rounded-full border-2 border-white px-8 py-3.5 text-base font-semibold text-white soft-press transition hover:bg-white hover:text-black sm:py-4"
                >
                  <CmsText id="heroBestsellersCta" />
                </a>
              </div>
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
                      id="homeHeroImage"
                      alt="Happy couple with Testosterone Booster Plus in a bedroom setting"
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

        <div className="border-b border-black/10 bg-band-promo px-4 py-8 sm:px-6 sm:py-10">
          <div className="mx-auto max-w-6xl">
            <DismissiblePromoGif variant="inline" />
          </div>
        </div>

        <SoftReveal as="section" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div id="about" className="max-w-3xl">
            <CmsText
              id="aboutEyebrow"
              as="p"
              className="text-sm font-medium uppercase tracking-widest text-black/45"
            />
            <CmsText
              id="aboutTitle"
              as="h2"
              className="mt-3 text-2xl font-semibold tracking-tight text-black sm:text-3xl"
            />
            <CmsText id="aboutBody" as="p" className="mt-4 text-black/75" />
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            <article className="rounded-2xl border-2 border-black bg-white p-6 soft-lift sm:p-8">
              <CmsText id="testosteroneTitle" as="h3" className="text-lg font-semibold text-black" />
              <CmsText id="testosteroneBody" as="p" className="mt-3 text-sm leading-relaxed text-black/75" />
              <ul className="mt-5 space-y-3 text-sm text-black/80">
                {(["testosteronePoint1", "testosteronePoint2", "testosteronePoint3", "testosteronePoint4"] as const).map(
                  (id) => (
                    <li key={id} className="flex gap-3">
                      <span
                        className="mt-1.5 h-2 w-2 shrink-0 rounded-full border border-black bg-[#c9fa49]"
                        aria-hidden
                      />
                      <CmsText id={id} />
                    </li>
                  ),
                )}
              </ul>
            </article>

            <article className="rounded-2xl border-2 border-black bg-[#c9fa49]/15 p-6 soft-lift sm:p-8">
              <CmsText id="coq10Title" as="h3" className="text-lg font-semibold text-black" />
              <CmsText id="coq10Body" as="p" className="mt-3 text-sm leading-relaxed text-black/75" />
              <CmsText id="coq10Drop" as="p" className="mt-3 text-sm leading-relaxed text-black/75" />
              <ul className="mt-5 space-y-3 text-sm text-black/80">
                {(["coq10Point1", "coq10Point2", "coq10Point3", "coq10Point4"] as const).map((id) => (
                  <li key={id} className="flex gap-3">
                    <span
                      className="mt-1.5 h-2 w-2 shrink-0 rounded-full border border-black bg-[#c9fa49]"
                      aria-hidden
                    />
                    <CmsText id={id} />
                  </li>
                ))}
              </ul>
            </article>
          </div>

          <div className="mt-6 rounded-2xl bg-black px-6 py-8 text-white sm:px-8">
            <CmsText id="aboutResult" as="p" className="text-base leading-relaxed text-white/85 sm:text-lg" />
            <CmsText
              id="aboutGoodNews"
              as="p"
              className="mt-4 text-base font-medium leading-relaxed text-[#c9fa49] sm:text-lg"
            />
          </div>
        </SoftReveal>

        <SoftReveal>
          <FeaturedShopSection products={homepageProducts} cms={cms} />
        </SoftReveal>

        <SoftReveal>
          <OurSupplementsSection />
        </SoftReveal>

        <SoftReveal>
          <ReviewsSection
            reviews={reviews}
            products={products}
            titleKey="reviewsHomeTitle"
            summaryKey="reviewsHomeSummary"
          />
        </SoftReveal>

        <SoftReveal>
          <ClosingPitchSection />
        </SoftReveal>

        <SoftReveal as="section" className="mx-auto max-w-6xl px-4 pt-16 pb-14 text-center sm:px-6 sm:pb-16">
          <CmsText
            id="orderStartTitle"
            as="h2"
            className="text-2xl font-semibold text-black sm:text-3xl"
          />
          <CmsText id="orderStartBody" as="p" className="mt-3 text-black/65" />
          <Link
            href="/shop"
            className="mt-8 inline-flex rounded-full bg-black px-10 py-4 text-base font-semibold text-white soft-press hover:bg-black/90"
          >
            <CmsText id="orderStartCta" />
          </Link>
        </SoftReveal>
      </main>
      <SiteFooter />
    </div>
  );
}

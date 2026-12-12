import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  OtherProductsCarousel,
  type CrossSellItem,
} from "@/components/OtherProductsCarousel";
import { JsonLd } from "@/components/JsonLd";
import { ReviewsSection } from "@/components/ReviewsSection";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { CmsText } from "@/components/CmsText";
import { DismissiblePromoGif } from "@/components/DismissiblePromoGif";
import { ProductOrderActions } from "@/components/ProductOrderActions";
import { ProductPrice } from "@/components/ProductPrice";
import { PromoCelebration } from "@/components/PromoCelebration";
import { SiteImage } from "@/components/SiteImage";
import { getCatalogProduct, getCatalogProducts, getReviewsForProduct, getSiteCopy } from "@/lib/catalog";
import { isCmsPreview } from "@/lib/cms";
import { IMAGE_WIDTH } from "@/lib/imageUrl";
import { productPriceView } from "@/lib/productPricing";
import { toWaNumber } from "@/lib/orders";
import {
  absoluteAssetUrl,
  absoluteUrl,
  breadcrumbJsonLd,
  productJsonLd,
} from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getCatalogProduct(slug);
  if (!product) return { title: "Product" };
  const description = (product.detailIntro || product.subtitle || product.tagline).slice(0, 160);
  const url = absoluteUrl(`/order/${product.slug}`);
  return {
    title: product.name,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      title: `${product.name} | Thruxta Vitals`,
      description,
      url,
      images: [
        {
          url: absoluteAssetUrl(product.image),
          alt: product.imageAlt || product.name,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.name} | Thruxta Vitals`,
      description,
      images: [absoluteAssetUrl(product.image)],
    },
  };
}

export default async function ProductOrderPage({ params }: Props) {
  const { slug } = await params;
  const product = await getCatalogProduct(slug);
  if (!product) notFound();

  const [productReviews, catalog, copy, cms] = await Promise.all([
    getReviewsForProduct(slug),
    getCatalogProducts(),
    getSiteCopy(),
    isCmsPreview(),
  ]);
  const otherProducts = catalog.filter((p) => p.slug !== product.slug);
  const crossSellItems: CrossSellItem[] = otherProducts.map((p) => ({
    product: p,
    key: p.slug,
  }));
  const pricing = productPriceView(product);

  return (
    <div className="flex min-h-full flex-col bg-background">
      <JsonLd
        data={productJsonLd(
          product,
          productReviews.map((r) => ({
            rating: r.rating,
            author: r.author,
            body: r.body,
          })),
        )}
      />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Shop", path: "/shop" },
          { name: product.name, path: `/order/${product.slug}` },
        ])}
      />
      <PromoCelebration active={pricing.onSale} label={pricing.label} />
      <SiteHeader />
      <main className="flex-1">
        <nav
          aria-label="Breadcrumb"
          className="border-b border-black/10 bg-black/5 px-4 py-4 sm:px-6"
        >
          <ol className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 text-sm text-black/70">
            <li>
              <Link href="/" className="hover:text-black">
                Home
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li>
              <Link href="/shop" className="hover:text-black">
                Shop
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li className="font-medium text-black" aria-current="page">
              {product.name}
            </li>
          </ol>
        </nav>

        {slug === "testosterone-booster-plus" ? (
          <div className="border-b border-black/10 bg-band-promo px-4 py-6 sm:px-6 sm:py-8">
            <div className="mx-auto max-w-6xl">
              <DismissiblePromoGif variant="inline" />
            </div>
          </div>
        ) : null}

        <article className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
          <div className="grid gap-10 lg:grid-cols-2 lg:gap-14 lg:items-start">
            <div className="space-y-4 lg:sticky lg:top-24">
              <div
                className="relative aspect-square overflow-hidden rounded-2xl border-2 border-black bg-black/5"
                data-cms-hint={cms ? `/admin/products/${slug}` : undefined}
              >
                <SiteImage
                  src={product.image}
                  alt={product.imageAlt}
                  fill
                  priority
                  className="object-cover"
                  deliveryWidth={IMAGE_WIDTH.detail}
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              </div>
              {product.lifestyleImage ? (
                <div className="relative hidden aspect-[3/2] overflow-hidden rounded-2xl border-2 border-black bg-accent lg:block">
                  <SiteImage
                    src={product.lifestyleImage}
                    alt={`${product.name} lifestyle`}
                    fill
                    className="object-cover object-top"
                    deliveryWidth={IMAGE_WIDTH.detail}
                    sizes="50vw"
                  />
                </div>
              ) : null}
            </div>

            <div data-cms-hint={cms ? `/admin/products/${slug}` : undefined}>
              <h1 className="text-3xl font-semibold tracking-tight text-black sm:text-4xl">
                {product.name}
              </h1>
              <p className="mt-2 text-lg font-medium text-black/80">{product.subtitle}</p>

              <ul className="mt-5 space-y-1.5 text-sm text-black/75">
                {product.specs.map((line) => (
                  <li key={line}>{line}</li>
                ))}
                {product.brand ? <li>Brand: {product.brand}</li> : null}
                <li aria-label="Rating">Rating: ★★★★★</li>
              </ul>

              <ProductPrice product={product} size="lg" className="mt-5" />
              {product.available && product.stockQty > 0 ? (
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-black/15 bg-accent/35 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-black">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent ring-1 ring-black/40" aria-hidden />
                  {product.stockQty} in stock
                </p>
              ) : (
                <p className="mt-2 inline-flex flex-wrap items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-red-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-red-600" aria-hidden />
                  Out of stock{product.stockNote ? ` — ${product.stockNote}` : ""}
                </p>
              )}

              <div
                id="order-product"
                className="mt-6 flex scroll-mt-28 flex-col gap-4 pb-20 sm:flex-row sm:items-center sm:pb-24"
              >
                <ProductOrderActions
                  productSlug={product.slug}
                  productName={product.name}
                  available={product.available && product.stockQty > 0}
                  variants={product.variants}
                  catalog={catalog.map((item) => ({
                    slug: item.slug,
                    name: item.name,
                    priceNgn: item.priceNgn,
                    available: item.available && item.stockQty > 0,
                    stockQty: item.stockQty,
                  }))}
                  waNumber={toWaNumber(copy.phone)}
                />
                <Link
                  href="/shop"
                  className="text-center text-sm font-medium text-black underline underline-offset-4 hover:text-black/70"
                >
                  <CmsText id="productBackLink" />
                </Link>
              </div>

              {product.sections.length > 0 ? (
                <div className="mt-10 space-y-10 border-t border-black/10 pt-10">
                  {product.sections.map((section) => (
                    <section key={section.heading}>
                      <h2 className="text-xl font-semibold tracking-tight text-black">
                        {section.heading}
                      </h2>
                      <div className="mt-4 space-y-4 text-sm leading-relaxed text-black/75 sm:text-base">
                        {section.blocks.map((block, index) => {
                          if (block.type === "p") {
                            return <p key={`${section.heading}-p-${index}`}>{block.text}</p>;
                          }
                          if (block.type === "ul") {
                            return (
                              <ul
                                key={`${section.heading}-ul-${index}`}
                                className="list-disc space-y-2 pl-5"
                              >
                                {block.items.map((item) => (
                                  <li key={item}>{item}</li>
                                ))}
                              </ul>
                            );
                          }
                          if (block.type === "ol") {
                            return (
                              <ol
                                key={`${section.heading}-ol-${index}`}
                                className="list-decimal space-y-3 pl-5"
                              >
                                {block.items.map((item) => (
                                  <li key={item}>{item}</li>
                                ))}
                              </ol>
                            );
                          }
                          return (
                            <div key={`${section.heading}-g-${index}`}>
                              <p className="font-semibold text-black">{block.title}</p>
                              <p className="mt-1">{block.text}</p>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  ))}
                </div>
              ) : (
                <>
                  <p className="mt-8 text-black/75">{product.detailIntro}</p>
                  <CmsText
                    id="productWhyHeading"
                    as="h2"
                    className="mt-10 text-sm font-semibold uppercase tracking-wider text-black"
                  />
                  <ul className="mt-4 space-y-6">
                    {product.benefits.map((b) => (
                      <li key={b.title}>
                        <p className="font-semibold text-black">{b.title}</p>
                        <p className="mt-1 text-sm text-black/70">{b.description}</p>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              <CmsText id="productDisclaimer" as="p" className="mt-8 text-xs text-black/50" />
            </div>
          </div>

          {product.lifestyleImage ? (
            <div className="relative mt-10 aspect-[3/2] overflow-hidden rounded-2xl border-2 border-black bg-accent lg:hidden">
              <SiteImage
                src={product.lifestyleImage}
                alt={`${product.name} lifestyle`}
                fill
                className="object-cover object-top"
                deliveryWidth={IMAGE_WIDTH.hero}
                sizes="100vw"
              />
            </div>
          ) : null}
        </article>

        {crossSellItems.length > 0 ? (
          <section
            className="border-t border-black/10 bg-band-promo px-4 py-8 sm:px-6 sm:py-10"
            aria-labelledby="other-products-heading"
          >
            <div className="mx-auto max-w-6xl">
              <h2
                id="other-products-heading"
                className="text-lg font-semibold text-black sm:text-xl"
                data-cms={cms ? "otherProductsTitle" : undefined}
              >
                {copy.otherProductsTitle}
              </h2>
              <div className="-mx-4 sm:-mx-6">
                <OtherProductsCarousel items={crossSellItems} cms={cms} />
              </div>
            </div>
          </section>
        ) : null}

        <ReviewsSection
          title={`Reviews · ${product.name}`}
          reviews={productReviews}
          products={catalog}
          reviewProductName={product.name}
          productSlug={product.slug}
          summaryLabel={
            productReviews.length === 0
              ? "No reviews yet — be the first."
              : `${productReviews.length} reviews · ${product.name}`
          }
        />
      </main>
      <SiteFooter />
    </div>
  );
}

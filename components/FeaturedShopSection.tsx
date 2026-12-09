import Link from "next/link";
import { CmsText } from "@/components/CmsText";
import { FeaturedShopInteractive } from "@/components/FeaturedShopInteractive";
import { getShopCategories, getSiteCopy, type CatalogProduct } from "@/lib/catalog";
import { brandParts } from "@/lib/siteCopy";

type FeaturedShopSectionProps = {
  products: CatalogProduct[];
  id?: string;
  showViewAll?: boolean;
  /** Hide the headline row (used on /shop where the page has its own title). */
  omitTitleRow?: boolean;
  cms?: boolean;
};

export async function FeaturedShopSection({
  products,
  id = "featured-shop",
  showViewAll = true,
  omitTitleRow = false,
  cms = false,
}: FeaturedShopSectionProps) {
  const [copy, categories] = await Promise.all([getSiteCopy(), getShopCategories()]);
  const heading = brandParts(copy.bestsellersTitle);
  return (
    <section
      id={id}
      className="border-t border-white/10 bg-band-bestsellers px-4 py-14 sm:px-6 sm:py-20"
    >
      <div className="mx-auto max-w-6xl">
        {!omitTitleRow ? (
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-2xl">
              <h2
                className="text-3xl font-bold tracking-tight text-white sm:text-4xl"
                data-cms={cms ? "bestsellersTitle" : undefined}
              >
                {heading.lead}
                {heading.accent ? <span className="text-accent-outlined"> {heading.accent}</span> : null}
              </h2>
              <CmsText
                id="bestsellersBody"
                as="p"
                className="mt-3 text-base text-white/65 sm:text-lg"
              />
            </div>
            {showViewAll ? (
              <Link
                href="/shop"
                className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-full border-2 border-[#c9fa49] px-5 py-2.5 text-sm font-semibold text-[#c9fa49] transition hover:bg-[#c9fa49]/15"
              >
                <CmsText id="bestsellersCta" />
                <span aria-hidden className="text-base leading-none">
                  ↑
                </span>
              </Link>
            ) : null}
          </div>
        ) : null}

        <div className={omitTitleRow ? "" : "mt-10"}>
          <FeaturedShopInteractive products={products} categories={categories} cms={cms} />
        </div>
      </div>
    </section>
  );
}

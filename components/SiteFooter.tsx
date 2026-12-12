import Link from "next/link";
import { BrandLockup } from "@/components/BrandLockup";
import { CmsText } from "@/components/CmsText";
import { getCatalogProducts, getSiteCopy } from "@/lib/catalog";
import { INSTAGRAM_URL, TIKTOK_URL } from "@/lib/contact";
import { toWaNumber } from "@/lib/orders";

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden fill="currentColor">
      <path d="M14.5 3c.4 2.6 1.8 4.4 4.3 4.7v2.5c-1.5 0-2.9-.5-4.2-1.4v6.6c0 3.4-2.6 6.1-6.1 6.1S2.4 18.8 2.4 15.4c0-3.3 2.5-6 5.8-6.1v2.6c-1.7.1-3.1 1.5-3.1 3.5 0 1.9 1.5 3.5 3.4 3.5s3.4-1.6 3.4-3.5V3h2.6Z" />
    </svg>
  );
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.435 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
    </svg>
  );
}

export async function SiteFooter() {
  const [copy, products] = await Promise.all([getSiteCopy(), getCatalogProducts()]);
  const phoneHref = `tel:+${toWaNumber(copy.phone)}`;
  const waHref = `https://wa.me/${toWaNumber(copy.phone)}`;

  return (
    <footer id="site-footer" className="border-t border-black/10 bg-black text-white">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <div className="grid min-w-0 grid-cols-1 gap-8 sm:grid-cols-2 sm:gap-10 lg:grid-cols-3 lg:gap-12">
          <div className="min-w-0 sm:col-span-2 lg:col-span-1">
            <p className="text-lg font-semibold">
              <BrandLockup
                variant="footer"
                className="max-h-11 max-w-[min(100%,14rem)] object-contain object-left"
                accentClassName="text-accent-outlined"
              />
            </p>
            <CmsText
              id="footerBlurb"
              as="p"
              group="settings"
              className="mt-3 max-w-xl text-sm leading-relaxed break-words text-white/65"
            />
            <nav
              aria-label="Footer site links"
              className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-sm font-medium text-white/80 sm:mt-6 sm:gap-x-5"
            >
              <Link href="/" className="hover:text-white">
                Home
              </Link>
              <Link href="/shop" className="hover:text-white">
                Shop
              </Link>
              <Link href="/#featured-shop" className="hover:text-white">
                Bestsellers
              </Link>
              <Link href="/#why-buy" className="hover:text-white">
                Why Thruxta
              </Link>
            </nav>
            <div className="mt-4 flex w-full flex-col gap-2 sm:mt-5 sm:flex-row sm:flex-wrap">
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-accent hover:text-black sm:w-auto sm:justify-start sm:py-2"
              >
                <InstagramIcon className="h-4 w-4 shrink-0" />
                Instagram
              </a>
              <a
                href={TIKTOK_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-accent hover:text-black sm:w-auto sm:justify-start sm:py-2"
              >
                <TikTokIcon className="h-4 w-4 shrink-0" />
                TikTok
              </a>
            </div>
          </div>

          <div className="min-w-0">
            <p className="text-sm font-semibold uppercase tracking-wider text-accent-outlined">
              Products
            </p>
            <nav aria-label="Footer product links" className="mt-3 flex flex-col gap-2.5 text-sm text-white/80 sm:gap-2">
              {products.map((product) => (
                <Link
                  key={product.slug}
                  href={`/order/${product.slug}`}
                  className="break-words hover:text-white"
                >
                  {product.name}
                </Link>
              ))}
              <Link href="/shop" className="mt-1 font-medium text-accent hover:text-white">
                View all products
              </Link>
            </nav>
          </div>

          <div className="min-w-0">
            <p className="text-sm font-semibold uppercase tracking-wider text-accent-outlined">Contact</p>
            <CmsText id="hours" as="p" group="settings" className="mt-2 text-xs text-white/50" />
            <p className="mt-4 text-sm break-words text-white/85">
              <span className="text-white/55">Phone · </span>
              <a
                href={phoneHref}
                className="font-medium text-white underline decoration-white/30 underline-offset-2 hover:decoration-white"
              >
                <CmsText id="phone" group="settings" />
              </a>
            </p>
            {copy.email ? (
              <p className="mt-3 text-sm break-all text-white/85">
                <span className="text-white/55">Email · </span>
                <a
                  href={`mailto:${copy.email}`}
                  className="font-medium text-white underline decoration-white/30 underline-offset-2"
                >
                  <CmsText id="email" group="settings" />
                </a>
              </p>
            ) : null}
            <p className="mt-3">
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full max-w-full items-center justify-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white/15 sm:w-auto sm:justify-start sm:py-2"
              >
                <WhatsAppIcon className="h-5 w-5 shrink-0 text-[#25D366]" />
                <span className="min-w-0 truncate">
                  WhatsApp <CmsText id="phone" group="settings" />
                </span>
              </a>
            </p>
            <p className="mt-4 max-w-sm text-sm leading-relaxed break-words text-white/85">
              <span className="text-white/55">Address · </span>
              <CmsText id="address" group="settings" />
            </p>
          </div>
        </div>

        <p className="mt-8 border-t border-white/10 pt-6 text-center text-[11px] leading-relaxed text-white/45 sm:mt-10 sm:pt-8 sm:text-xs">
          © {new Date().getFullYear()} {copy.brandName}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}

import Link from "next/link";
import { BrandLockup } from "@/components/BrandLockup";
import { CartButton } from "@/components/CartButton";
import { getSiteCopy } from "@/lib/catalog";
import { toWaNumber } from "@/lib/orders";

export async function SiteHeader() {
  const copy = await getSiteCopy();
  return (
    <header className="sticky top-0 z-40 border-b border-black/10 bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:gap-3 sm:px-6">
        <Link href="/" className="min-w-0 shrink text-lg font-semibold tracking-tight text-black">
          <BrandLockup variant="header" className="sm:h-9" />
        </Link>
        <nav className="flex shrink-0 items-center gap-1.5 text-sm font-medium sm:gap-6">
          <Link
            href="/"
            className="rounded-full px-2.5 py-2 text-black/80 transition-colors duration-200 hover:bg-accent hover:text-black sm:px-4"
          >
            Home
          </Link>
          <Link
            href="/shop"
            className="rounded-full bg-black px-2.5 py-2 text-white transition-colors duration-200 hover:bg-accent hover:text-black sm:px-4"
          >
            Shop
          </Link>
          <CartButton waNumber={toWaNumber(copy.phone)} />
        </nav>
      </div>
    </header>
  );
}

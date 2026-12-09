import { cookies } from "next/headers";
import { getCatalogProducts } from "@/lib/catalog";
import { prisma } from "@/lib/db";

export const CART_COOKIE = "thruxta_cart";
const ABANDONED_MS = 60 * 60 * 1000;

export type PublicCartItem = {
  slug: string;
  name: string;
  priceNgn: number;
  qty: number;
  available: boolean;
  stockQty: number;
  lineTotalNgn: number;
};

export type PublicCart = {
  items: PublicCartItem[];
  phone: string;
  email: string;
  totalNgn: number;
  count: number;
};

async function tokenFromCookie(): Promise<{ token: string; fresh: boolean }> {
  const jar = await cookies();
  const existing = jar.get(CART_COOKIE)?.value;
  if (existing && existing.length >= 20 && existing.length <= 80) {
    return { token: existing, fresh: false };
  }
  return { token: crypto.randomUUID(), fresh: true };
}

export function cartCookie(token: string) {
  return {
    name: CART_COOKIE,
    value: token,
    options: {
      httpOnly: true,
      sameSite: "lax" as const,
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 90,
    },
  };
}

async function presentCart(token: string | null): Promise<PublicCart> {
  const row = token
    ? await prisma.cart.findUnique({ where: { token }, include: { lines: true } })
    : null;
  const catalog = await getCatalogProducts();
  const items: PublicCartItem[] = [];
  for (const line of row?.status === "converted" ? [] : row?.lines ?? []) {
    const product = catalog.find((item) => item.slug === line.productSlug);
    if (!product) continue;
    const stockQty = Math.max(0, product.stockQty);
    const available = product.available && stockQty > 0;
    const maxQty = available ? Math.min(99, stockQty) : 0;
    const qty = available ? Math.max(1, Math.min(maxQty, line.qty)) : line.qty;
    items.push({
      slug: product.slug,
      name: product.name,
      priceNgn: product.priceNgn,
      qty,
      available,
      stockQty,
      lineTotalNgn: available ? product.priceNgn * qty : 0,
    });
  }
  const totalNgn = items.reduce((sum, item) => sum + item.lineTotalNgn, 0);
  return {
    items,
    phone: row?.status === "converted" ? "" : row?.phone ?? "",
    email: row?.status === "converted" ? "" : row?.email ?? "",
    totalNgn,
    count: items.reduce((sum, item) => (item.available ? sum + item.qty : sum), 0),
  };
}

export async function readPublicCart(): Promise<{ cart: PublicCart; token: string; setCookie: boolean }> {
  const { token, fresh } = await tokenFromCookie();
  const row = fresh ? null : await prisma.cart.findUnique({ where: { token } });
  return { cart: await presentCart(fresh || !row ? null : token), token, setCookie: fresh };
}

export async function mutateCart(input: {
  slug?: string;
  qty?: number;
  increment?: boolean;
  ensure?: boolean;
  phone?: string;
  email?: string;
  remove?: boolean;
  clear?: boolean;
}): Promise<{ cart: PublicCart; token: string; fresh: boolean }> {
  const { token, fresh } = await tokenFromCookie();
  let row = await prisma.cart.findUnique({ where: { token } });
  if (!row || row.status === "converted") {
    row = await prisma.cart.upsert({
      where: { token },
      update: { status: "open", phone: "", email: "", remindedAt: null },
      create: { token },
    });
  }

  if (input.clear) {
    await prisma.cartLine.deleteMany({ where: { cartId: row.id } });
  }

  if (input.slug) {
    const catalog = await getCatalogProducts();
    const product = catalog.find((item) => item.slug === input.slug);
    if (!product || !product.available || product.stockQty < 1) {
      throw new Error("That product is not available");
    }
    const maxQty = Math.max(1, Math.min(99, product.stockQty));
    const existing = await prisma.cartLine.findUnique({
      where: { cartId_productSlug: { cartId: row.id, productSlug: product.slug } },
    });
    if (input.remove) {
      if (existing) await prisma.cartLine.delete({ where: { id: existing.id } });
    } else if (input.ensure) {
      if (!existing) {
        await prisma.cartLine.create({ data: { cartId: row.id, productSlug: product.slug, qty: 1 } });
      }
    } else if (input.increment) {
      const qty = Math.min(maxQty, (existing?.qty ?? 0) + 1);
      if (existing && existing.qty >= maxQty) {
        throw new Error(`Only ${maxQty} left in stock`);
      }
      await prisma.cartLine.upsert({
        where: { cartId_productSlug: { cartId: row.id, productSlug: product.slug } },
        update: { qty },
        create: { cartId: row.id, productSlug: product.slug, qty },
      });
    } else if (typeof input.qty === "number") {
      const qty = Math.floor(input.qty);
      if (qty < 1) {
        if (existing) await prisma.cartLine.delete({ where: { id: existing.id } });
      } else {
        const capped = Math.min(maxQty, qty);
        await prisma.cartLine.upsert({
          where: { cartId_productSlug: { cartId: row.id, productSlug: product.slug } },
          update: { qty: capped },
          create: { cartId: row.id, productSlug: product.slug, qty: capped },
        });
      }
    }
    await prisma.cart.update({ where: { id: row.id }, data: { updatedAt: new Date() } });
  }

  if (typeof input.phone === "string" || typeof input.email === "string") {
    await prisma.cart.update({
      where: { id: row.id },
      data: {
        phone: typeof input.phone === "string" ? input.phone.trim().slice(0, 40) : undefined,
        email: typeof input.email === "string" ? input.email.trim().slice(0, 120) : undefined,
      },
    });
  }

  return { cart: await presentCart(token), token, fresh };
}

export async function convertCart() {
  const jar = await cookies();
  const token = jar.get(CART_COOKIE)?.value;
  if (!token) return;
  const row = await prisma.cart.findUnique({ where: { token } });
  if (!row || row.status === "converted") return;
  await prisma.cartLine.deleteMany({ where: { cartId: row.id } });
  await prisma.cart.update({
    where: { id: row.id },
    data: { status: "converted" },
  });
}

export async function abandonedCarts() {
  const cutoff = new Date(Date.now() - ABANDONED_MS);
  const rows = await prisma.cart.findMany({
    where: {
      status: "open",
      updatedAt: { lt: cutoff },
      lines: { some: {} },
      OR: [{ phone: { not: "" } }, { email: { not: "" } }],
    },
    include: { lines: true },
    orderBy: { updatedAt: "asc" },
  });
  const catalog = await getCatalogProducts();
  return rows
    .filter((row) => !row.remindedAt || row.remindedAt < row.updatedAt)
    .map((row) => {
      const items = row.lines.map((line) => {
        const product = catalog.find((item) => item.slug === line.productSlug);
        const price = product?.priceNgn ?? 0;
        return {
          slug: line.productSlug,
          name: product?.name ?? line.productSlug,
          qty: line.qty,
          lineTotalNgn: price * line.qty,
        };
      });
      return {
        id: row.id,
        phone: row.phone,
        email: row.email,
        updatedAt: row.updatedAt.toISOString(),
        totalNgn: items.reduce((sum, item) => sum + item.lineTotalNgn, 0),
        items,
      };
    });
}

"use client";

import { ApiError, apiGet, apiInvalidate, apiSend } from "@/lib/apiClient";

export type ClientCart = {
  items: {
    slug: string;
    name: string;
    priceNgn: number;
    qty: number;
    available: boolean;
    stockQty: number;
    lineTotalNgn: number;
  }[];
  phone: string;
  email: string;
  totalNgn: number;
  count: number;
};

const emptyCart: ClientCart = { items: [], phone: "", email: "", totalNgn: 0, count: 0 };

/** Coalesce rapid qty taps into one POST (last body wins). */
let cartWriteTimer: ReturnType<typeof setTimeout> | null = null;
let cartWriteBody: Record<string, unknown> | null = null;
let cartWriteWaiters: Array<{
  resolve: (cart: ClientCart) => void;
  reject: (error: unknown) => void;
}> = [];

function parseCart(data: unknown): ClientCart {
  if (data && typeof data === "object" && "cart" in data) {
    const cart = (data as { cart?: ClientCart }).cart;
    if (cart) return cart;
  }
  return emptyCart;
}

export async function fetchCart(): Promise<ClientCart> {
  try {
    const data = await apiGet<{ cart?: ClientCart }>("/api/cart", { cacheMs: 800 });
    return parseCart(data);
  } catch {
    return emptyCart;
  }
}

async function flushCartWrite(): Promise<void> {
  const body = cartWriteBody;
  const waiters = cartWriteWaiters;
  cartWriteBody = null;
  cartWriteWaiters = [];
  cartWriteTimer = null;
  if (!body) return;

  try {
    const data = await apiSend<{ cart?: ClientCart; error?: string }>("/api/cart", {
      method: "POST",
      body,
      dedupeKey: "cart:write",
    });
    if (!data?.cart) throw new Error(data?.error || "Could not update the cart");
    apiInvalidate("/api/cart");
    window.dispatchEvent(new Event("thruxta-cart"));
    for (const waiter of waiters) waiter.resolve(data.cart);
  } catch (error) {
    const message =
      error instanceof ApiError
        ? error.message
        : error instanceof Error
          ? error.message
          : "Could not update the cart";
    for (const waiter of waiters) waiter.reject(new Error(message));
  }
}

export async function updateCart(body: Record<string, unknown>): Promise<ClientCart> {
  cartWriteBody = { ...(cartWriteBody || {}), ...body };
  return new Promise<ClientCart>((resolve, reject) => {
    cartWriteWaiters.push({ resolve, reject });
    if (cartWriteTimer) clearTimeout(cartWriteTimer);
    cartWriteTimer = setTimeout(() => {
      void flushCartWrite();
    }, 120);
  });
}

export function onCartChange(listener: () => void) {
  window.addEventListener("thruxta-cart", listener);
  return () => window.removeEventListener("thruxta-cart", listener);
}

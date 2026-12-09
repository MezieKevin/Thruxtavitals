import { fullNameForSlot } from "@/lib/nigerianNames";
import { PRODUCTS } from "@/lib/products";

/** How long the alert stays fully visible, then fades. The wait after it hides changes every time. */
export const ORDER_VISIBLE_MS = 5200;
export const ORDER_EXIT_MS = 320;

/** First toast of the shared schedule. Every tab walks the same gaps from here. */
const ORDER_EPOCH = Date.UTC(2026, 0, 1);

export type OrderPhase = "in" | "out" | "hidden";

type OrderWindow = {
  slot: number;
  start: number;
  fadeAt: number;
  hideAt: number;
  nextStart: number;
};

/** 0–1, stable for a slot and a salt, so every visitor gets the same gap. */
function unit(slot: number, salt: number): number {
  let h = Math.imul(slot + 1, 0x9e3779b1) ^ Math.imul(salt + 1, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/**
 * Quiet time after this toast hides, before the next one.
 * About two in five waits are a few seconds. The rest stretch into minutes,
 * and about one in four is longer than ten minutes.
 */
export function gapAfterSlot(slot: number): number {
  const roll = unit(slot, 1);
  const span = unit(slot, 2);
  if (roll < 0.4) return 4_000 + Math.floor(span * 41_000);
  if (roll < 0.75) return 60_000 + Math.floor(span * 7 * 60_000);
  return 10 * 60_000 + Math.floor(span * 18 * 60_000);
}

let cached: OrderWindow | null = null;

function windowAt(slot: number, start: number): OrderWindow {
  const hideAt = start + ORDER_VISIBLE_MS;
  return {
    slot,
    start,
    fadeAt: hideAt - ORDER_EXIT_MS,
    hideAt,
    nextStart: hideAt + gapAfterSlot(slot),
  };
}

function locate(now: number): OrderWindow {
  let slot = 0;
  let start = ORDER_EPOCH;
  if (cached && now >= cached.start) {
    if (now < cached.nextStart) return cached;
    slot = cached.slot + 1;
    start = cached.nextStart;
  }
  for (let guard = 0; guard < 2_000_000; guard += 1) {
    const win = windowAt(slot, start);
    if (now < win.nextStart) {
      cached = win;
      return win;
    }
    slot += 1;
    start = win.nextStart;
  }
  cached = windowAt(slot, start);
  return cached;
}

/** Shared slot for every tab and every visitor at this moment. */
export function orderSlot(now = Date.now()): number {
  return locate(now).slot;
}

export function orderPhase(now = Date.now()): OrderPhase {
  const win = locate(now);
  if (now < win.start || now >= win.hideAt) return "hidden";
  if (now < win.fadeAt) return "in";
  return "out";
}

/** Milliseconds until the next show / fade / hide boundary. */
export function msUntilNextOrderBoundary(now = Date.now()): number {
  const win = locate(now);
  if (now < win.start) return win.start - now;
  if (now < win.fadeAt) return win.fadeAt - now;
  if (now < win.hideAt) return win.hideAt - now;
  return win.nextStart - now;
}

/**
 * The order line for a slot. Name, product, and timing are fixed for that
 * slot, so two tabs open at the same time show the same sentence. The name
 * comes from a full permutation, so that exact full name is not used again
 * until every other full name has appeared.
 */
export function orderLineForSlot(slot: number): string {
  const name = fullNameForSlot(slot);
  const product = PRODUCTS[Math.abs(slot) % PRODUCTS.length]!;
  const secs = 12 + (Math.abs(slot) % 80);
  return `${name} made an order for ${product.name} ${secs} seconds ago.`;
}

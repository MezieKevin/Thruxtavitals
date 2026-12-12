"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useRegisterModalOpen } from "@/components/ModalOverlayContext";
import { OrderModal, type CheckoutProduct } from "@/components/OrderModal";
import { QtyStepper } from "@/components/QtyStepper";
import { fetchCart, onCartChange, updateCart, type ClientCart } from "@/lib/cartClient";
import { formatNgn } from "@/lib/orderPricing";

const empty: ClientCart = { items: [], phone: "", email: "", totalNgn: 0, count: 0 };

type CheckoutSession = {
  productSlug: string;
  productName: string;
  catalog: CheckoutProduct[];
  lines: { slug: string; quantity: number }[];
  phone: string;
  email: string;
  singleStep: boolean;
};

export function CartButton({ waNumber }: { waNumber: string }) {
  const [cart, setCart] = useState<ClientCart>(empty);
  const [open, setOpen] = useState(false);
  const [checkout, setCheckout] = useState(false);
  const [checkoutSession, setCheckoutSession] = useState<CheckoutSession | null>(null);
  const [error, setError] = useState("");
  const [qtyNotice, setQtyNotice] = useState("");
  const [removeSlug, setRemoveSlug] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);

  useRegisterModalOpen(open);

  const availableItems = useMemo(
    () => cart.items.filter((item) => item.available && item.stockQty > 0),
    [cart.items],
  );
  /** One product line → fill full details in one pass (uses the empty space). */
  const singleItemCheckout = availableItems.length === 1;

  useEffect(() => {
    let cancel = false;
    function load() {
      void fetchCart().then((next) => {
        if (cancel) return;
        setCart(next);
      });
    }
    load();
    const stop = onCartChange(load);
    return () => {
      cancel = true;
      stop();
    };
  }, []);

  useEffect(() => {
    if (!open) {
      setCheckout(false);
      setCheckoutSession(null);
      setError("");
      setQtyNotice("");
      setRemoveSlug(null);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  // Auto-open single-item checkout when the drawer opens with exactly one item.
  // Do not exit checkout when the cart later clears (successful order).
  useEffect(() => {
    if (!open || checkout || checkoutSession) return;
    if (!singleItemCheckout) return;
    beginCheckout(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, singleItemCheckout, checkout, checkoutSession]);

  function buildSession(singleStep: boolean): CheckoutSession {
    const items = singleStep ? availableItems : cart.items;
    return {
      productSlug: singleStep ? availableItems[0]?.slug || "" : "",
      productName: items.map((item) => item.name).join(", ") || "your order",
      catalog: cart.items.map((item) => ({
        slug: item.slug,
        name: item.name,
        priceNgn: item.priceNgn,
        available: item.available,
        stockQty: item.stockQty,
      })),
      lines: cart.items.map((item) => ({
        slug: item.slug,
        quantity: item.qty,
      })),
      phone: cart.phone,
      email: cart.email,
      singleStep,
    };
  }

  function beginCheckout(singleStep: boolean) {
    setError("");
    setQtyNotice("");
    if (availableItems.length === 0) {
      setError("Add an in-stock item before checkout.");
      return;
    }
    setCheckoutSession(buildSession(singleStep));
    setCheckout(true);
  }

  async function changeQty(slug: string, qty: number) {
    setError("");
    setQtyNotice("");
    try {
      const next = await updateCart({ slug, qty });
      setCart(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update quantity");
    }
  }

  async function confirmRemove() {
    if (!removeSlug || removing) return;
    setRemoving(true);
    try {
      await changeQty(removeSlug, 0);
      setRemoveSlug(null);
    } finally {
      setRemoving(false);
    }
  }

  function closeDrawer() {
    setOpen(false);
  }

  function leaveCheckout() {
    // After a successful order the cart is empty — close the drawer entirely.
    if (cart.items.length === 0) {
      closeDrawer();
      return;
    }
    setCheckout(false);
    setCheckoutSession(null);
  }

  const removeItem = cart.items.find((item) => item.slug === removeSlug);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="relative rounded-full border border-black/15 px-3 py-2 text-sm font-semibold text-black transition-colors duration-200 hover:border-accent hover:bg-accent hover:text-black"
      >
        Cart
        {cart.count > 0 ? (
          <span className="ml-1.5 inline-flex min-w-5 justify-center rounded-full bg-accent px-1.5 text-xs text-black">
            {cart.count}
          </span>
        ) : null}
      </button>
      {open
        ? createPortal(
            <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
              <button
                type="button"
                aria-label="Close cart"
                className="absolute inset-0"
                onClick={closeDrawer}
              />
              <aside
                className={`relative flex h-full min-h-0 w-full max-w-md flex-col overflow-hidden bg-white shadow-xl ${
                  checkout ? "p-0" : "p-4 sm:p-5"
                }`}
              >
                {checkout && checkoutSession ? (
                  <OrderModal
                    productSlug={checkoutSession.productSlug}
                    productName={checkoutSession.productName}
                    catalog={checkoutSession.catalog}
                    waNumber={waNumber}
                    initialLines={checkoutSession.lines}
                    initialContact={{
                      phone: checkoutSession.phone,
                      email: checkoutSession.email,
                    }}
                    open={checkout}
                    onClose={() => {
                      if (checkoutSession.singleStep) closeDrawer();
                      else leaveCheckout();
                    }}
                    onCancelOrder={closeDrawer}
                    variant="drawer"
                    singleStep={checkoutSession.singleStep}
                  />
                ) : (
                  <>
                    <div className="flex shrink-0 items-center justify-between gap-3">
                      <h2 className="min-w-0 text-lg font-semibold">Your cart</h2>
                      <button
                        type="button"
                        onClick={closeDrawer}
                        className="shrink-0 text-sm font-semibold underline"
                      >
                        Close
                      </button>
                    </div>
                    {cart.items.length === 0 ? (
                      <p className="mt-8 text-sm text-black/60">Your cart is empty.</p>
                    ) : (
                      <ul className="mt-4 min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain pr-1">
                        {cart.items.map((item) => {
                          const maxQty = Math.max(1, Math.min(99, item.stockQty || 1));
                          const disabled = !item.available || item.stockQty < 1;
                          return (
                            <li key={item.slug} className="border-b border-black/10 pb-4">
                              <p className="min-w-0 font-semibold break-words">{item.name}</p>
                              <p className="text-sm text-black/60">{formatNgn(item.priceNgn)}</p>
                              {disabled ? (
                                <p className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-red-700">
                                  <span
                                    className="h-1.5 w-1.5 rounded-full bg-red-600"
                                    aria-hidden
                                  />
                                  Out of stock
                                </p>
                              ) : (
                                <p className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-black/15 bg-accent/35 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-black">
                                  <span
                                    className="h-1.5 w-1.5 rounded-full bg-accent ring-1 ring-black/40"
                                    aria-hidden
                                  />
                                  {item.stockQty} in stock
                                </p>
                              )}
                              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-2">
                                <QtyStepper
                                  value={item.qty}
                                  max={maxQty}
                                  disabled={disabled}
                                  onChange={(next) => void changeQty(item.slug, next)}
                                  onRemoveRequest={() => {
                                    setQtyNotice("");
                                    setRemoveSlug(item.slug);
                                  }}
                                  onStockLimit={(max) => {
                                    setError("");
                                    setQtyNotice(
                                      max === 1
                                        ? "Only 1 left in stock."
                                        : `Only ${max} left in stock.`,
                                    );
                                  }}
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    setQtyNotice("");
                                    setRemoveSlug(item.slug);
                                  }}
                                  className="text-sm font-semibold text-red-600"
                                >
                                  Remove
                                </button>
                                <span className="ml-auto text-sm font-semibold">
                                  {formatNgn(item.lineTotalNgn)}
                                </span>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                    <div className="mt-4 shrink-0 space-y-3 border-t border-black/10 pt-4">
                      <p className="flex justify-between text-sm font-semibold">
                        <span>Total</span>
                        <span>{formatNgn(cart.totalNgn)}</span>
                      </p>
                      <p className="text-xs text-black/55">
                        Phone, email, and delivery details come next.
                      </p>
                      {qtyNotice ? (
                        <p className="text-sm font-medium text-amber-800">{qtyNotice}</p>
                      ) : null}
                      {error ? <p className="text-sm text-red-600">{error}</p> : null}
                      <button
                        type="button"
                        disabled={availableItems.length === 0}
                        onClick={() => beginCheckout(false)}
                        className="w-full rounded-full bg-black py-3 text-sm font-semibold text-white disabled:opacity-50"
                      >
                        Checkout
                      </button>
                    </div>
                  </>
                )}
              </aside>
              <ConfirmDialog
                open={Boolean(removeSlug)}
                title="Remove this product?"
                body={
                  removeItem
                    ? `${removeItem.name} will be removed from your order.`
                    : "This product will be removed from your order."
                }
                confirmLabel="Remove"
                cancelLabel="Keep it"
                tone="danger"
                pending={removing}
                onConfirm={() => void confirmRemove()}
                onCancel={() => {
                  if (!removing) setRemoveSlug(null);
                }}
              />
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

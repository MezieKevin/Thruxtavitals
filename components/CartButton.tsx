"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useRegisterModalOpen } from "@/components/ModalOverlayContext";
import { OrderModal, type CheckoutProduct } from "@/components/OrderModal";
import { fetchCart, onCartChange, updateCart, type ClientCart } from "@/lib/cartClient";
import { formatNgn } from "@/lib/orderPricing";

const empty: ClientCart = { items: [], phone: "", email: "", totalNgn: 0, count: 0 };

export function CartButton({ waNumber }: { waNumber: string }) {
  const [cart, setCart] = useState<ClientCart>(empty);
  const [open, setOpen] = useState(false);
  const [checkout, setCheckout] = useState(false);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");

  useRegisterModalOpen(open);

  useEffect(() => {
    let cancel = false;
    function load() {
      void fetchCart().then((next) => {
        if (cancel) return;
        setCart(next);
        setPhone(next.phone);
        setEmail(next.email);
      });
    }
    load();
    const stop = onCartChange(load);
    return () => {
      cancel = true;
      stop();
    };
  }, []);

  async function changeQty(slug: string, qty: number) {
    const next = await updateCart({ slug, qty });
    setCart(next);
  }

  async function startCheckout() {
    if (!phone.trim()) {
      setError("Add a phone number so we can reach you about this cart.");
      return;
    }
    setError("");
    const next = await updateCart({ phone: phone.trim(), email: email.trim() });
    setCart(next);
    setCheckout(true);
  }

  function closeDrawer() {
    setOpen(false);
    setCheckout(false);
  }

  const catalog: CheckoutProduct[] = cart.items.map((item) => ({
    slug: item.slug,
    name: item.name,
    priceNgn: item.priceNgn,
    available: item.available,
    stockQty: item.stockQty,
  }));

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="relative rounded-full border border-black/15 px-3 py-2 text-sm font-semibold text-black transition-colors duration-200 hover:border-[#c9fa49] hover:bg-[#c9fa49] hover:text-black"
      >
        Cart
        {cart.count > 0 ? (
          <span className="ml-1.5 inline-flex min-w-5 justify-center rounded-full bg-[#c9fa49] px-1.5 text-xs text-black">
            {cart.count}
          </span>
        ) : null}
      </button>
      {open
        ? createPortal(
            <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
              <button type="button" aria-label="Close cart" className="absolute inset-0" onClick={closeDrawer} />
              <aside className="relative flex h-full w-full max-w-md flex-col bg-white p-5 shadow-xl">
                {checkout ? (
                  <OrderModal
                    productSlug=""
                    productName={cart.items.map((item) => item.name).join(", ") || "your order"}
                    catalog={catalog}
                    waNumber={waNumber}
                    initialLines={cart.items.map((item) => ({ slug: item.slug, quantity: item.qty }))}
                    initialContact={{ phone: cart.phone || phone, email: cart.email || email }}
                    open={checkout}
                    onClose={() => setCheckout(false)}
                    variant="drawer"
                  />
                ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-semibold">Your cart</h2>
                      <button type="button" onClick={closeDrawer} className="text-sm font-semibold underline">
                        Close
                      </button>
                    </div>
                    {cart.items.length === 0 ? (
                      <p className="mt-8 text-sm text-black/60">Your cart is empty.</p>
                    ) : (
                      <ul className="mt-4 flex-1 space-y-4 overflow-y-auto">
                        {cart.items.map((item) => (
                          <li key={item.slug} className="border-b border-black/10 pb-4">
                            <p className="font-semibold">{item.name}</p>
                            <p className="text-sm text-black/60">{formatNgn(item.priceNgn)}</p>
                            {!item.available || item.stockQty < 1 ? (
                              <p className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-red-700">
                                <span className="h-1.5 w-1.5 rounded-full bg-red-600" aria-hidden />
                                Out of stock
                              </p>
                            ) : (
                              <p className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-black/15 bg-[#c9fa49]/35 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-black">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#c9fa49] ring-1 ring-black/40" aria-hidden />
                                {item.stockQty} in stock
                              </p>
                            )}
                            <div className="mt-2 flex items-center gap-2">
                              <input
                                type="number"
                                min={1}
                                max={Math.max(1, Math.min(99, item.stockQty || 1))}
                                value={item.qty}
                                disabled={!item.available || item.stockQty < 1}
                                onChange={(event) => void changeQty(item.slug, Number(event.target.value))}
                                className="w-16 rounded-lg border border-black/20 px-2 py-1 text-center text-sm disabled:bg-black/5"
                              />
                              <button
                                type="button"
                                onClick={() => void changeQty(item.slug, 0)}
                                className="text-sm font-semibold text-red-600"
                              >
                                Remove
                              </button>
                              <span className="ml-auto text-sm font-semibold">{formatNgn(item.lineTotalNgn)}</span>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="mt-4 space-y-3 border-t border-black/10 pt-4">
                      <p className="flex justify-between text-sm font-semibold">
                        <span>Total</span>
                        <span>{formatNgn(cart.totalNgn)}</span>
                      </p>
                      <label className="block text-sm font-medium">
                        Phone
                        <input
                          value={phone}
                          onChange={(event) => setPhone(event.target.value)}
                          className="mt-1 w-full rounded-lg border border-black/20 px-3 py-2"
                        />
                      </label>
                      <label className="block text-sm font-medium">
                        Email, if you have one
                        <input
                          type="email"
                          value={email}
                          onChange={(event) => setEmail(event.target.value)}
                          className="mt-1 w-full rounded-lg border border-black/20 px-3 py-2"
                        />
                      </label>
                      {error ? <p className="text-sm text-red-600">{error}</p> : null}
                      <button
                        type="button"
                        disabled={
                          cart.items.length === 0 ||
                          !cart.items.some((item) => item.available && item.stockQty > 0)
                        }
                        onClick={() => void startCheckout()}
                        className="w-full rounded-full bg-black py-3 text-sm font-semibold text-white disabled:opacity-50"
                      >
                        Checkout
                      </button>
                    </div>
                  </>
                )}
              </aside>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { useRegisterModalOpen } from "@/components/ModalOverlayContext";
import { SiteSelect } from "@/components/SiteSelect";
import { citiesForState } from "@/lib/ngCities";
import { NIGERIAN_STATES } from "@/lib/ngStates";
import { CaptchaField } from "@/components/CaptchaField";
import { apiSend } from "@/lib/apiClient";
import { fetchCart, updateCart } from "@/lib/cartClient";
import { formatNgn } from "@/lib/orderPricing";

type Step = "shipping" | "payment" | "complete";

type CartLine = {
  slug: string;
  included: boolean;
  quantity: number;
};

type OrderSnapshot = {
  lines: { slug: string; name: string; qty: number; lineTotalNgn: number }[];
  totalNgn: number;
};

export type CheckoutProduct = {
  slug: string;
  name: string;
  priceNgn: number;
  available: boolean;
  stockQty?: number;
};

function buildInitialCart(primarySlug: string, catalog: CheckoutProduct[]): CartLine[] {
  const sorted = [...catalog].sort((a, b) => {
    if (a.slug === primarySlug) return -1;
    if (b.slug === primarySlug) return 1;
    return 0;
  });
  return sorted.map((p) => ({
    slug: p.slug,
    included: p.slug === primarySlug && p.available,
    quantity: 1,
  }));
}

function buildOrderSnapshotFromCart(
  cart: CartLine[],
  catalog: CheckoutProduct[],
): OrderSnapshot | null {
  const lines = cart
    .filter((l) => {
      if (!l.included || l.quantity < 1) return false;
      const p = catalog.find((item) => item.slug === l.slug);
      return Boolean(p?.available && (p.stockQty ?? 0) > 0);
    })
    .map((l) => {
      const p = catalog.find((item) => item.slug === l.slug);
      const unit = p?.priceNgn ?? 0;
      const maxQty = Math.min(99, Math.max(1, p?.stockQty ?? 1));
      const qty = Math.min(l.quantity, maxQty);
      return {
        slug: l.slug,
        name: p?.name ?? l.slug,
        qty,
        lineTotalNgn: unit * qty,
      };
    });
  const totalNgn = lines.reduce((s, x) => s + x.lineTotalNgn, 0);
  if (lines.length === 0 || totalNgn <= 0) return null;
  return { lines, totalNgn };
}

export type OrderModalProps = {
  productSlug: string;
  productName: string;
  catalog: CheckoutProduct[];
  open: boolean;
  onClose: () => void;
  waNumber: string;
  initialLines?: { slug: string; quantity: number }[];
  initialContact?: { phone: string; email: string };
  /** Keep checkout in the cart drawer instead of a centered popup. */
  variant?: "modal" | "drawer";
  /** Selected options for the primary product, e.g. "200mg · Green". */
  primaryVariantLabel?: string;
};

type FormState = {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  state: string;
  town: string;
  busStop: string;
  street: string;
  shipDifferent: boolean;
  altAddress: string;
  orderNotes: string;
};

const emptyForm: FormState = {
  firstName: "",
  lastName: "",
  phone: "",
  email: "",
  state: "",
  town: "",
  busStop: "",
  street: "",
  shipDifferent: false,
  altAddress: "",
  orderNotes: "",
};

export function OrderModal({
  productSlug,
  productName,
  catalog,
  open,
  onClose,
  waNumber,
  initialLines,
  initialContact,
  variant = "modal",
  primaryVariantLabel = "",
}: OrderModalProps) {
  useRegisterModalOpen(open && variant === "modal");

  const titleId = useId();
  const [step, setStep] = useState<Step>("shipping");
  const [form, setForm] = useState<FormState>(emptyForm);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [cartLines, setCartLines] = useState<CartLine[]>(() =>
    buildInitialCart(productSlug, catalog),
  );
  const [submitError, setSubmitError] = useState("");
  const cartLinesRef = useRef(cartLines);
  cartLinesRef.current = cartLines;
  const [submitting, setSubmitting] = useState(false);
  const [orderNumber, setOrderNumber] = useState<string>("");
  const [completedAt, setCompletedAt] = useState<Date | null>(null);
  const [orderSnapshot, setOrderSnapshot] = useState<OrderSnapshot | null>(null);
  const [customerEmailSent, setCustomerEmailSent] = useState(false);
  const [confirmWant, setConfirmWant] = useState(true);
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaReset, setCaptchaReset] = useState(0);
  const orderIdempotencyKey = useRef(
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `order-${Date.now()}-${Math.random().toString(36).slice(2)}`,
  );

  const cartTotals = useMemo(() => {
    let subtotal = 0;
    const rows: {
      slug: string;
      name: string;
      unitNgn: number;
      qty: number;
      lineTotalNgn: number;
      included: boolean;
      isPrimary: boolean;
    }[] = [];
    for (const line of cartLines) {
      const p = catalog.find((item) => item.slug === line.slug);
      const unit = p?.priceNgn ?? 0;
      const lineTotal = line.included ? unit * line.quantity : 0;
      if (line.included) subtotal += lineTotal;
      rows.push({
        slug: line.slug,
        name: p?.name ?? line.slug,
        unitNgn: unit,
        qty: line.quantity,
        lineTotalNgn: lineTotal,
        included: line.included,
        isPrimary: line.slug === productSlug,
      });
    }
    return { rows, subtotal };
  }, [cartLines, catalog, productSlug]);

  const updateCartQty = useCallback(
    (slug: string, qty: number) => {
      const item = catalog.find((product) => product.slug === slug);
      const stock = Math.max(0, item?.stockQty ?? 0);
      if (!item?.available || stock < 1) return;
      const maxQty = Math.min(99, stock);
      const q = Math.max(1, Math.min(maxQty, Math.floor(qty) || 1));
      setCartLines((prev) =>
        prev.map((l) => (l.slug === slug ? { ...l, quantity: q } : l)),
      );
      void updateCart({ slug, qty: q }).catch(() => undefined);
    },
    [catalog],
  );

  const toggleCartLine = useCallback(
    (slug: string) => {
      if (slug === productSlug) return;
      const item = catalog.find((product) => product.slug === slug);
      if (item && !item.available) return;
      setCartLines((prev) =>
        prev.map((l) =>
          l.slug === slug ? { ...l, included: !l.included } : l,
        ),
      );
    },
    [catalog, productSlug],
  );

  const setField = useCallback(
    (key: keyof FormState, value: string | boolean) => {
      setForm((f) => ({ ...f, [key]: value }));
      setFieldErrors((e) => ({ ...e, [key]: undefined }));
    },
    [],
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    if (variant === "modal") {
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.removeEventListener("keydown", onKey);
        document.body.style.overflow = prev;
      };
    }
    return () => {
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose, variant]);

  useEffect(() => {
    if (!open) {
      setStep("shipping");
      setForm(emptyForm);
      setFieldErrors({});
      setCartLines(initialLines?.map((line) => ({ slug: line.slug, included: true, quantity: line.quantity })) ?? buildInitialCart(productSlug, catalog));
      setOrderNumber("");
      setCustomerEmailSent(false);
      setSubmitError("");
      setCompletedAt(null);
      setOrderSnapshot(null);
      setConfirmWant(true);
      return;
    }
    let cancel = false;
    void (async () => {
      if (productSlug) {
        try {
          await updateCart({ slug: productSlug, ensure: true });
        } catch {
          return;
        }
      }
      const next = await fetchCart();
      if (cancel) return;
      if (next.items.length > 0) {
        setCartLines(
          next.items.map((item) => ({
            slug: item.slug,
            included: item.available,
            quantity: item.qty,
          })),
        );
      }
      setForm((current) => ({
        ...current,
        phone: next.phone || initialContact?.phone || current.phone,
        email: next.email || initialContact?.email || current.email,
      }));
    })();
    return () => {
      cancel = true;
    };
    // The saved cart is the source of truth once the popup is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, productSlug]);

  const validateShipping = (): boolean => {
    const labels: Partial<Record<keyof FormState, string>> = {
      firstName: "First name",
      lastName: "Last name",
      phone: "Phone",
      email: "Email",
      state: "State",
      town: "Town",
      busStop: "Nearest bus stop or landmark",
      street: "Street address",
      altAddress: "Alternate address",
    };
    const req: (keyof FormState)[] = [
      "firstName",
      "lastName",
      "phone",
      "state",
      "town",
      "busStop",
      "street",
    ];
    const next: Partial<Record<keyof FormState, string>> = {};
    for (const k of req) {
      const v = String(form[k]).trim();
      if (!v) next[k] = `${labels[k] ?? k} is required`;
    }
    const phoneDigits = form.phone.replace(/\D/g, "");
    if (form.phone.trim() && (phoneDigits.length < 10 || phoneDigits.length > 14)) {
      next.phone = "Enter a valid phone number";
    }
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = "Enter a valid email";
    }
    if (form.shipDifferent && !form.altAddress.trim()) {
      next.altAddress = "Alternate address is required";
    }
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const goPayment = () => {
    if (!validateShipping()) return;
    setStep("payment");
  };

  const submitOrder = async () => {
    if (!validateShipping()) {
      setStep("shipping");
      return;
    }
    const snapshotForPayload = buildOrderSnapshotFromCart(cartLinesRef.current, catalog);
    if (!snapshotForPayload) {
      setSubmitError("Choose at least one product");
      return;
    }

    if (!captchaToken) {
      setSubmitError("Complete the security check");
      return;
    }
    setSubmitting(true);
    setSubmitError("");
    const payload = {
      primaryProductSlug: productSlug,
      primaryProductName: productName,
      lines: snapshotForPayload.lines.map((line) =>
        line.slug === productSlug && primaryVariantLabel
          ? { ...line, variantLabel: primaryVariantLabel }
          : line,
      ),
      totalNgn: snapshotForPayload.totalNgn,
      form,
      submittedAt: new Date().toISOString(),
      captchaToken,
      idempotencyKey: orderIdempotencyKey.current,
    };
    try {
      const data = await apiSend<{
        ok?: boolean;
        error?: string;
        orderNumber?: string;
        notified?: { customerEmail?: string | null };
      }>("/api/order", {
        method: "POST",
        body: payload,
        headers: { "Idempotency-Key": orderIdempotencyKey.current },
        dedupeKey: `order:submit:${orderIdempotencyKey.current}`,
      });
      if (!data.orderNumber) {
        setSubmitError(data.error || "Could not place the order");
        setCaptchaToken("");
        setCaptchaReset((n) => n + 1);
        setSubmitting(false);
        return;
      }
      setOrderNumber(data.orderNumber);
      setCustomerEmailSent(Boolean(data.notified?.customerEmail));
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Could not place the order");
      setCaptchaToken("");
      setCaptchaReset((n) => n + 1);
      setSubmitting(false);
      return;
    }

    const finalSnapshot = buildOrderSnapshotFromCart(cartLinesRef.current, catalog);
    if (!finalSnapshot) {
      setSubmitting(false);
      return;
    }

    try {
      await updateCart({ clear: true });
      setCartLines([]);
    } catch {
      // Order already placed — keep success UI even if cart clear fails.
    }

    setCompletedAt(new Date());
    setOrderSnapshot(finalSnapshot);
    setStep("complete");
    setSubmitting(false);
  };

  if (!open) return null;

  const inputClass =
    "mt-1 w-full rounded-lg border border-black/20 bg-white px-3 py-2 text-black outline-none ring-[#c9fa49] focus:ring-2";
  const drawer = variant === "drawer";

  const panel = (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={
          drawer
            ? "relative flex h-full min-h-0 w-full flex-col overflow-hidden bg-white soft-page-in"
            : "relative z-10 flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border-2 border-black bg-white shadow-xl soft-pop-in"
        }
      >
        <div className={`flex shrink-0 items-start justify-between gap-3 border-b border-black/10 bg-zinc-50 ${drawer ? "px-0 py-3" : "px-4 py-4 sm:px-6"}`}>
          <div className="min-w-0 pr-2">
            <h2 id={titleId} className="text-lg font-bold text-neutral-900 sm:text-xl">
              {step === "complete" ? "Order received" : "Finish your order"}
            </h2>
            {step !== "complete" ? (
              <p className="mt-1 text-xs text-black/60 sm:text-sm">
                Pay on delivery — we confirm details on WhatsApp after checkout.
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-full border border-black/15 px-3 py-1.5 text-sm font-medium text-black hover:bg-black/5"
          >
            {drawer ? "Back" : "Close"}
          </button>
        </div>

        <div className={`min-h-0 flex-1 overflow-y-auto ${drawer ? "px-0 py-4" : "px-4 py-5 sm:px-6 sm:py-6"}`}>
          {step !== "complete" ? (
            <p className="mb-4 text-center text-xs font-bold text-black/80 sm:text-sm">
              <span className="text-[#d4af37] drop-shadow-sm">4.9★</span> average
              from buyers this year
            </p>
          ) : null}

          {step !== "complete" ? (
            <div className="mb-6 flex justify-center gap-2 text-xs font-semibold sm:text-sm">
              <span
                className={`rounded-full px-3 py-1 ${
                  step === "shipping"
                    ? "bg-[#c9fa49] text-black"
                    : "bg-black/10 text-black/60"
                }`}
              >
                1 · Delivery details
              </span>
              <span className="text-black/30">→</span>
              <span
                className={`rounded-full px-3 py-1 ${
                  step === "payment"
                    ? "bg-[#c9fa49] text-black"
                    : "bg-black/10 text-black/60"
                }`}
              >
                2 · Pay on delivery
              </span>
            </div>
          ) : null}

          {step === "shipping" ? (
            <div className="space-y-4">
              <p className="text-center text-sm font-semibold text-black">
                We&apos;re sending {productName} to you — where should we deliver?
              </p>
              <p
                className="mx-auto max-w-md rounded-xl border-2 border-black bg-[#c9fa49]/40 px-4 py-3 text-center text-base font-bold leading-snug text-black shadow-sm sm:text-lg"
                role="status"
              >
                Delivery address
              </p>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium text-black">
                  First name
                  <input
                    value={form.firstName}
                    onChange={(e) => setField("firstName", e.target.value)}
                    className={inputClass}
                    autoComplete="given-name"
                  />
                  {fieldErrors.firstName ? (
                    <span className="mt-1 block text-xs text-red-600">
                      First name is required
                    </span>
                  ) : null}
                </label>
                <label className="block text-sm font-medium text-black">
                  Last name
                  <input
                    value={form.lastName}
                    onChange={(e) => setField("lastName", e.target.value)}
                    className={inputClass}
                    autoComplete="family-name"
                  />
                  {fieldErrors.lastName ? (
                    <span className="mt-1 block text-xs text-red-600">
                      Last name is required
                    </span>
                  ) : null}
                </label>
              </div>

              <label className="block text-sm font-medium text-black">
                Phone / WhatsApp{" "}
                <span className="font-normal text-black/55">
                  (one number is fine)
                </span>
                <input
                  value={form.phone}
                  onChange={(e) => setField("phone", e.target.value)}
                  type="tel"
                  className={inputClass}
                  autoComplete="tel"
                />
                {fieldErrors.phone ? (
                  <span className="mt-1 block text-xs text-red-600">
                    Phone number is required
                  </span>
                ) : null}
              </label>

              <label className="block text-sm font-medium text-black">
                Email{" "}
                <span className="font-normal text-black/55">(optional)</span>
                <span className="mt-0.5 block text-xs font-normal text-black/50">
                  For your order confirmation
                </span>
                <input
                  value={form.email}
                  onChange={(e) => setField("email", e.target.value)}
                  type="email"
                  className={inputClass}
                  autoComplete="email"
                />
                {fieldErrors.email ? (
                  <span className="mt-1 block text-xs text-red-600">
                    {fieldErrors.email}
                  </span>
                ) : null}
              </label>

              <label className="block text-sm font-medium text-black">
                State
                <SiteSelect
                  value={form.state}
                  onChange={(value) => {
                    setForm((current) => ({ ...current, state: value, town: "" }));
                    setFieldErrors((errors) => ({ ...errors, state: undefined, town: undefined }));
                  }}
                  placeholder="Select state"
                  className={inputClass}
                  options={NIGERIAN_STATES.map((state) => ({ value: state, label: state }))}
                />
                {fieldErrors.state ? (
                  <span className="mt-1 block text-xs text-red-600">
                    State is required
                  </span>
                ) : null}
              </label>

              <label className="block text-sm font-medium text-black">
                Town / City
                <SiteSelect
                  value={form.town}
                  onChange={(value) => setField("town", value)}
                  placeholder={form.state ? "Select town / city" : "Select a state first"}
                  disabled={!form.state}
                  className={inputClass}
                  options={citiesForState(form.state).map((city) => ({ value: city, label: city }))}
                />
                {fieldErrors.town ? (
                  <span className="mt-1 block text-xs text-red-600">
                    Town / City is required
                  </span>
                ) : null}
              </label>

              <label className="block text-sm font-medium text-black">
                Nearest bus stop or landmark
                <input
                  value={form.busStop}
                  onChange={(e) => setField("busStop", e.target.value)}
                  placeholder="Bus stop, junction, or nearby landmark"
                  className={inputClass}
                />
                {fieldErrors.busStop ? (
                  <span className="mt-1 block text-xs text-red-600">
                    Nearest bus stop or landmark is required
                  </span>
                ) : null}
              </label>

              <label className="block text-sm font-medium text-black">
                Street address
                <input
                  value={form.street}
                  onChange={(e) => setField("street", e.target.value)}
                  placeholder="House number and street name"
                  className={inputClass}
                />
                {fieldErrors.street ? (
                  <span className="mt-1 block text-xs text-red-600">
                    Street address is required
                  </span>
                ) : null}
              </label>

              <label className="flex cursor-pointer items-center gap-2 text-sm text-black">
                <input
                  type="checkbox"
                  checked={form.shipDifferent}
                  onChange={(e) => setField("shipDifferent", e.target.checked)}
                  className="h-4 w-4 rounded border-black/30"
                />
                Ship to a different address?
              </label>

              {form.shipDifferent ? (
                <label className="block text-sm font-medium text-black">
                  Alternate shipping address
                  <textarea
                    value={form.altAddress}
                    onChange={(e) => setField("altAddress", e.target.value)}
                    rows={3}
                    className={inputClass}
                  />
                  {fieldErrors.altAddress ? (
                    <span className="mt-1 block text-xs text-red-600">
                      {fieldErrors.altAddress}
                    </span>
                  ) : null}
                </label>
              ) : null}

              <label className="block text-sm font-medium text-black">
                Order notes (optional)
                <textarea
                  value={form.orderNotes}
                  onChange={(e) => setField("orderNotes", e.target.value)}
                  rows={2}
                  className={inputClass}
                />
              </label>

              <button
                type="button"
                onClick={goPayment}
                className="w-full rounded-full bg-black py-3 text-sm font-semibold text-white hover:bg-black/90"
              >
                Continue — review & pay on delivery
              </button>
            </div>
          ) : null}

          {step === "payment" ? (
            <div className="space-y-5">
              <p className="text-center text-sm font-semibold text-black">
                Your cart — pay cash or transfer when it arrives
              </p>

              <div className="overflow-x-auto rounded-xl border border-black/15">
                <table className="w-full min-w-[320px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-black/10 bg-zinc-50">
                      <th className="px-2 py-2 font-semibold sm:px-3">Include</th>
                      <th className="px-2 py-2 font-semibold sm:px-3">Product</th>
                      <th className="px-2 py-2 font-semibold sm:px-3">Qty</th>
                      <th className="hidden px-2 py-2 text-right font-semibold sm:table-cell sm:px-3">
                        Unit
                      </th>
                      <th className="px-2 py-2 text-right font-semibold sm:px-3">
                        Line total
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {cartTotals.rows.map((row) => {
                      const line = cartLines.find((l) => l.slug === row.slug)!;
                      return (
                        <tr
                          key={row.slug}
                          className={`border-b border-black/5 last:border-0 ${
                            row.isPrimary ? "bg-[#c9fa49]/15" : ""
                          }`}
                        >
                          <td className="px-2 py-3 align-top sm:px-3">
                            <input
                              type="checkbox"
                              checked={line.included}
                              disabled={
                                row.isPrimary ||
                                submitting ||
                                !(
                                  catalog.find((item) => item.slug === row.slug)?.available &&
                                  (catalog.find((item) => item.slug === row.slug)?.stockQty ?? 0) > 0
                                )
                              }
                              onChange={() => toggleCartLine(row.slug)}
                              className="mt-1 h-4 w-4 rounded border-black/30 disabled:opacity-60"
                              title={
                                row.isPrimary
                                  ? "This item stays in your order"
                                  : undefined
                              }
                              aria-label={`Include ${row.name}`}
                            />
                          </td>
                          <td className="px-2 py-3 align-top sm:px-3">
                            <span className="font-medium text-black">
                              {row.name}
                            </span>
                            {row.isPrimary ? (
                              <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-wide text-black/50">
                                Started from this page
                              </span>
                            ) : null}
                            {!(
                              catalog.find((item) => item.slug === row.slug)?.available &&
                              (catalog.find((item) => item.slug === row.slug)?.stockQty ?? 0) > 0
                            ) ? (
                              <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-wide text-red-600">
                                Out of stock
                              </span>
                            ) : null}
                          </td>
                          <td className="px-2 py-3 align-top sm:px-3">
                            <input
                              type="number"
                              min={1}
                              max={Math.max(
                                1,
                                Math.min(
                                  99,
                                  catalog.find((item) => item.slug === row.slug)?.stockQty ?? 1,
                                ),
                              )}
                              value={line.quantity}
                              disabled={!line.included || submitting}
                              onChange={(e) =>
                                updateCartQty(row.slug, Number(e.target.value))
                              }
                              className="w-16 rounded-lg border border-black/20 px-2 py-1 text-center text-black disabled:bg-black/5"
                            />
                          </td>
                          <td className="hidden px-2 py-3 text-right align-top text-black/70 sm:table-cell sm:px-3">
                            {line.included ? formatNgn(row.unitNgn) : "—"}
                          </td>
                          <td className="px-2 py-3 text-right align-top font-semibold text-black sm:px-3">
                            {line.included ? formatNgn(row.lineTotalNgn) : "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between rounded-xl border-2 border-black bg-zinc-50 px-4 py-3">
                <span className="text-sm font-bold text-black">Order total</span>
                <span className="text-lg font-bold text-black">
                  {formatNgn(cartTotals.subtotal)}
                </span>
              </div>

              <p className="mx-auto max-w-md text-center text-sm font-bold leading-relaxed text-black sm:text-base">
                Want a bundle deal? WhatsApp us after you submit — we&apos;ll sort
                it out.
              </p>

              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-black/15 bg-zinc-50 p-3 text-sm font-medium text-black">
                <input
                  type="checkbox"
                  checked={confirmWant}
                  onChange={(e) => setConfirmWant(e.target.checked)}
                  className="h-4 w-4"
                />
                I confirm these products and quantities — bill me on delivery.
              </label>

              <div className="rounded-xl border border-black/10 bg-zinc-50 p-4 text-xs leading-relaxed text-black/80">
                <p className="font-bold text-black">
                  Our promise to you
                </p>
                <p className="mt-2">
                  Real specs, careful sourcing, labels you can trust. If something
                  isn&apos;t right, talk to us — we want you coming back.
                </p>
              </div>

              <CaptchaField onToken={setCaptchaToken} resetSignal={captchaReset} />

              {submitError ? (
                <p className="text-sm font-medium text-red-600">{submitError}</p>
              ) : null}

              <button
                type="button"
                disabled={
                  submitting ||
                  !confirmWant ||
                  !captchaToken ||
                  cartTotals.subtotal <= 0
                }
                onClick={submitOrder}
                className="w-full rounded-full bg-[#c9fa49] py-3 text-sm font-semibold text-black hover:brightness-95 disabled:opacity-60"
              >
                {submitting ? "Sending…" : "Submit my order"}
              </button>
            </div>
          ) : null}

          {step === "complete" && completedAt && orderSnapshot ? (
            <div className="space-y-5 text-sm text-black/80">
              <p className="text-center text-lg font-bold text-black">
                Got it — your order is in.
              </p>
              <p className="text-center text-sm text-black/70">
                Our customer service team will reach out to you soon to confirm your order and
                delivery details. No need to message us.
              </p>
              {customerEmailSent ? (
                <p className="text-center text-sm text-black/70">
                  A confirmation email is on its way to {form.email}.
                </p>
              ) : null}
              {waNumber ? (
                <p className="text-center text-xs text-black/55">
                  Questions?{" "}
                  <a
                    href={`https://wa.me/${waNumber}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-black underline underline-offset-2"
                  >
                    WhatsApp support
                  </a>
                </p>
              ) : null}

              <ul className="mx-auto max-w-md space-y-2 rounded-xl border border-black/10 bg-zinc-50 p-4 text-sm">
                <li className="flex justify-between gap-4">
                  <span className="text-black/60">Order number</span>
                  <span className="font-semibold text-black">{orderNumber}</span>
                </li>
                <li className="flex justify-between gap-4">
                  <span className="text-black/60">Date</span>
                  <span className="font-medium text-black">
                    {completedAt.toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </span>
                </li>
                <li className="flex justify-between gap-4">
                  <span className="text-black/60">Total</span>
                  <span className="font-semibold text-black">
                    {formatNgn(orderSnapshot.totalNgn)}
                  </span>
                </li>
                <li className="flex justify-between gap-4">
                  <span className="text-black/60">Payment method</span>
                  <span className="text-right font-medium text-black">
                    Cash / Bank Transfer on delivery
                  </span>
                </li>
              </ul>

              <div className="rounded-xl border border-black/10 bg-amber-50/80 p-4 text-xs leading-relaxed text-black/85">
                <strong>Pay on delivery</strong> — cash or bank transfer when your
                rider arrives. Have payment ready so we can keep deliveries fast for
                everyone.
              </div>

              <div>
                <p className="mb-2 font-semibold text-black">Order details</p>
                <div className="overflow-x-auto rounded-lg border border-black/15">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-black/10 bg-zinc-100">
                        <th className="px-3 py-2">Product</th>
                        <th className="px-3 py-2 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orderSnapshot.lines.map((l) => (
                        <tr key={l.slug} className="border-b border-black/5">
                          <td className="px-3 py-2">
                            {l.name} × {l.qty}
                          </td>
                          <td className="px-3 py-2 text-right font-medium">
                            {formatNgn(l.lineTotalNgn)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="mt-2 space-y-1 border-t border-black/10 pt-2 text-xs sm:text-sm">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>{formatNgn(orderSnapshot.totalNgn)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Payment method</span>
                    <span className="text-right">Cash / Bank Transfer on delivery</span>
                  </div>
                  <div className="flex justify-between font-semibold text-black">
                    <span>Total</span>
                    <span>{formatNgn(orderSnapshot.totalNgn)}</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-full border-2 border-black py-3 text-sm font-semibold text-black hover:bg-black/5"
              >
                Close
              </button>
            </div>
          ) : null}
        </div>
      </div>
  );

  if (drawer) return panel;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
      role="presentation"
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/60"
        aria-label="Close checkout"
        onClick={onClose}
      />
      {panel}
    </div>
  );
}

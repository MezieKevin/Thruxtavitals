"use client";

import Link from "next/link";
import { useState } from "react";
import { AdminToggle } from "@/components/admin/AdminToggle";
import { FieldCharCount } from "@/components/admin/FieldCharCount";
import { ImagePickerField } from "@/components/admin/ImagePickerField";
import { ConfirmDialog, type ConfirmDialogResult } from "@/components/ConfirmDialog";
import { SiteSelect } from "@/components/SiteSelect";
import { PRODUCT_LIMITS, clampText } from "@/lib/fieldLimits";
import { productPriceView } from "@/lib/productPricing";
import {
  VARIANT_KIND_PRESETS,
  type ProductVariant,
} from "@/lib/productVariants";
import {
  CATEGORY_ICON_OPTIONS,
  type ShopCategoryIcon,
} from "@/lib/shopCategories";
import { firstError, minLength, positiveInt, required } from "@/lib/validate";

export type ProductCategoryOption = {
  id: string;
  label: string;
  description: string;
  icon: string;
};

export type ProductFormValues = {
  slug: string;
  name: string;
  subtitle: string;
  brand: string;
  tagline: string;
  detailIntro: string;
  priceNgn: number;
  compareAtNgn: number;
  promoLabel: string;
  stockQty: number;
  available: boolean;
  status: "published" | "draft";
  stockNote: string;
  image: string;
  imageAlt: string;
  lifestyleImage: string;
  specs: string[];
  categoryId: string;
  showOnHome: boolean;
  variants: ProductVariant[];
};

type VariantDraft = {
  id: string;
  key: string;
  label: string;
  optionsText: string;
};

const fieldClass =
  "mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900";
const errorClass = "mt-1 text-xs font-medium text-red-600";
const hintClass = "mt-1 text-xs font-normal text-zinc-500";

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, PRODUCT_LIMITS.slug);
}

function formatAmountInput(value: number): string {
  if (!value) return "";
  return Math.round(value).toLocaleString("en-NG");
}

function parseAmountInput(raw: string): number {
  const digits = raw.replace(/[^\d]/g, "");
  if (!digits) return 0;
  return Math.round(Number(digits));
}

export function ProductForm({
  mode,
  product,
  categories: initialCategories,
}: {
  mode: "create" | "edit";
  product: ProductFormValues;
  categories: ProductCategoryOption[];
}) {
  const [fields, setFields] = useState(product);
  const [categories, setCategories] = useState(initialCategories);
  const [slugTouched, setSlugTouched] = useState(mode === "edit");
  const [errors, setErrors] = useState<
    Partial<Record<keyof ProductFormValues | "specs" | "newCategoryLabel", string>>
  >({});
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmSave, setConfirmSave] = useState(false);
  const [saveResult, setSaveResult] = useState<ConfirmDialogResult | null>(null);
  const [deleteResult, setDeleteResult] = useState<ConfirmDialogResult | null>(null);
  const [draftSpec, setDraftSpec] = useState("");
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [newCategoryLabel, setNewCategoryLabel] = useState("");
  const [newCategoryDescription, setNewCategoryDescription] = useState("");
  const [newCategoryIcon, setNewCategoryIcon] = useState<ShopCategoryIcon>("leaf");
  const [categoryPending, setCategoryPending] = useState(false);
  const [showDiscount, setShowDiscount] = useState(() => product.compareAtNgn > 0);
  const [variantDrafts, setVariantDrafts] = useState<VariantDraft[]>(() =>
    product.variants.map((variant, index) => ({
      id: `${variant.key}-${index}`,
      key: variant.key,
      label: variant.label,
      optionsText: variant.options.join(", "),
    })),
  );
  const discountPreview = productPriceView({
    priceNgn: Number(fields.priceNgn) || 0,
    compareAtNgn: showDiscount ? Number(fields.compareAtNgn) || 0 : 0,
    promoLabel: "",
  });

  function variantsFromDrafts(): ProductVariant[] {
    return variantDrafts
      .slice(0, PRODUCT_LIMITS.variantsMax)
      .map((draft) => {
        const key = clampText(draft.key.trim() || "custom", 40);
        const label = clampText(
          draft.label.trim() ||
            VARIANT_KIND_PRESETS.find((preset) => preset.key === key)?.label ||
            "Option",
          PRODUCT_LIMITS.variantLabel,
        );
        const options = draft.optionsText
          .split(/[\n,]/)
          .map((option) => clampText(option.trim(), PRODUCT_LIMITS.variantOption))
          .filter(Boolean);
        return { key, label, options };
      })
      .filter((variant) => variant.options.length > 0);
  }

  function set<K extends keyof ProductFormValues>(key: K, value: ProductFormValues[K]) {
    setFields((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  function addSpec() {
    const value = clampText(draftSpec.trim(), PRODUCT_LIMITS.spec);
    if (!value) return;
    if (fields.specs.length >= PRODUCT_LIMITS.specsMax) {
      setErrors((current) => ({
        ...current,
        specs: `At most ${PRODUCT_LIMITS.specsMax} specs`,
      }));
      return;
    }
    set("specs", [...fields.specs, value]);
    setDraftSpec("");
    setErrors((current) => ({ ...current, specs: undefined }));
  }

  function updateSpec(index: number, value: string) {
    set(
      "specs",
      fields.specs.map((spec, i) => (i === index ? value : spec)),
    );
  }

  function removeSpec(index: number) {
    set(
      "specs",
      fields.specs.filter((_, i) => i !== index),
    );
  }

  function validate(): boolean {
    const next: Partial<Record<keyof ProductFormValues | "specs", string>> = {};
    const nameError = firstError(required(fields.name, "Name"), minLength(fields.name, 2, "Name"));
    if (nameError) next.name = nameError;
    const slugError = firstError(required(fields.slug, "Link"), minLength(fields.slug, 2, "Link"));
    if (slugError) next.slug = slugError;
    const priceError = positiveInt(Number(fields.priceNgn), "Price");
    if (priceError) next.priceNgn = priceError;
    if (
      showDiscount &&
      Number(fields.compareAtNgn) > 0 &&
      Number(fields.compareAtNgn) <= Number(fields.priceNgn)
    ) {
      next.compareAtNgn = "Compare-at price must be higher than the sale price";
    }
    if (!Number.isFinite(Number(fields.stockQty)) || Number(fields.stockQty) < 0) {
      next.stockQty = "Stock must be 0 or more";
    }
    const taglineError = required(fields.tagline, "Tagline");
    if (taglineError) next.tagline = taglineError;
    if (!fields.categoryId) {
      next.categoryId = "Choose a category";
    }
    if (fields.specs.filter((spec) => spec.trim()).length === 0) {
      next.specs = "Add at least one spec shown on the product page";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function createCategory() {
    const label = newCategoryLabel.trim();
    if (!label) {
      setErrors((current) => ({ ...current, newCategoryLabel: "Category name is required" }));
      return;
    }
    setCategoryPending(true);
    setMessage("");
    const response = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        label,
        description: newCategoryDescription.trim(),
        icon: newCategoryIcon,
      }),
    });
    const data = (await response.json()) as {
      error?: string;
      category?: ProductCategoryOption;
    };
    setCategoryPending(false);
    if (!response.ok || !data.category) {
      setMessage(data.error || "Could not create category");
      return;
    }
    setCategories((current) =>
      [...current, data.category!].sort((a, b) => a.label.localeCompare(b.label)),
    );
    set("categoryId", data.category.id);
    setCreatingCategory(false);
    setNewCategoryLabel("");
    setNewCategoryDescription("");
    setNewCategoryIcon("leaf");
    setErrors((current) => ({ ...current, newCategoryLabel: undefined, categoryId: undefined }));
    setMessage(`Category “${data.category.label}” created`);
  }

  function requestSave(event: React.FormEvent) {
    event.preventDefault();
    setMessage("");
    setSaveResult(null);
    if (!validate()) return;
    setConfirmSave(true);
  }

  function closeSaveDialog() {
    const ok = saveResult?.ok;
    const created = mode === "create" && ok;
    setConfirmSave(false);
    setSaveResult(null);
    setPending(false);
    if (created) window.location.href = "/admin/products";
  }

  function closeDeleteDialog() {
    const ok = deleteResult?.ok;
    setConfirmDelete(false);
    setDeleteResult(null);
    setPending(false);
    if (ok) window.location.href = "/admin/products";
  }

  async function save() {
    if (pending || saveResult) return;
    setPending(true);
    setMessage("");
    setSaveResult(null);
    try {
      const payload = {
        slug: clampText(fields.slug, PRODUCT_LIMITS.slug),
        name: clampText(fields.name.trim(), PRODUCT_LIMITS.name),
        subtitle: clampText(fields.subtitle.trim(), PRODUCT_LIMITS.subtitle),
        brand: clampText(fields.brand.trim(), PRODUCT_LIMITS.brand),
        tagline: clampText(fields.tagline.trim(), PRODUCT_LIMITS.tagline),
        detailIntro: clampText(fields.detailIntro.trim(), PRODUCT_LIMITS.detailIntro),
        priceNgn: Number(fields.priceNgn),
        compareAtNgn: showDiscount
          ? Math.max(0, Math.round(Number(fields.compareAtNgn) || 0))
          : 0,
        // Empty so storefront always derives "% OFF" from compare-at vs sale price.
        promoLabel: "",
        stockQty: Math.max(0, Math.round(Number(fields.stockQty) || 0)),
        available: Math.max(0, Math.round(Number(fields.stockQty) || 0)) > 0,
        status: fields.status,
        stockNote: clampText(fields.stockNote.trim(), PRODUCT_LIMITS.stockNote),
        image: clampText(fields.image.trim(), PRODUCT_LIMITS.imageUrl),
        imageAlt: clampText(fields.imageAlt.trim(), PRODUCT_LIMITS.imageAlt),
        lifestyleImage: clampText(fields.lifestyleImage.trim(), PRODUCT_LIMITS.imageUrl),
        specs: fields.specs
          .map((spec) => clampText(spec.trim(), PRODUCT_LIMITS.spec))
          .filter(Boolean)
          .slice(0, PRODUCT_LIMITS.specsMax),
        categoryId: fields.categoryId,
        showOnHome: fields.showOnHome,
        variants: variantsFromDrafts(),
      };
      const response = await fetch(
        mode === "create" ? "/api/admin/products" : `/api/admin/products/${product.slug}`,
        {
          method: mode === "create" ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        product?: { slug: string };
      };
      if (!response.ok) {
        const detail = data.error || "Could not save";
        setMessage(detail);
        setSaveResult({ ok: false, message: detail });
        return;
      }
      setMessage("Saved");
      setSaveResult({
        ok: true,
        message: mode === "create" ? "Product added." : "Product saved.",
      });
    } catch (error) {
      const detail = error instanceof Error ? error.message : "Could not save";
      setMessage(detail);
      setSaveResult({ ok: false, message: detail });
    } finally {
      setPending(false);
    }
  }

  async function remove() {
    if (pending || deleteResult) return;
    setPending(true);
    setDeleteResult(null);
    try {
      const response = await fetch(`/api/admin/products/${product.slug}`, { method: "DELETE" });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        const detail = data.error || "Could not delete";
        setMessage(detail);
        setDeleteResult({ ok: false, message: detail });
        return;
      }
      setDeleteResult({ ok: true, message: "Product deleted." });
    } catch (error) {
      const detail = error instanceof Error ? error.message : "Could not delete";
      setMessage(detail);
      setDeleteResult({ ok: false, message: detail });
    } finally {
      setPending(false);
    }
  }

  const live = fields.status === "published";

  return (
    <>
      <form onSubmit={requestSave} className="space-y-4 soft-page-in">
        <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">{mode === "create" ? "New product" : fields.name}</h2>
              <p className="mt-1 text-sm text-zinc-500">
                These fields map to the shop card and product page customers see.
              </p>
            </div>
            <p className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-semibold text-zinc-700">
              {live
                ? Number(fields.stockQty) > 0
                  ? `${fields.stockQty} in stock · Live`
                  : "Out of stock · Live"
                : "Draft · Hidden"}
            </p>
          </div>

          <div className="mt-4 space-y-3">
            <AdminToggle
              checked={live}
              onChange={(next) => set("status", next ? "published" : "draft")}
              label="Show on site"
              description="Off keeps it in admin only. Shop, homepage, and product URL stay hidden."
              onLabel="Live on site"
              offLabel="Draft — hidden"
            />
            <AdminToggle
              checked={fields.showOnHome}
              onChange={(next) => set("showOnHome", next)}
              label="Show on homepage"
              description="Adds this product to the homepage bestsellers section. Shop listing is separate."
              onLabel="On homepage"
              offLabel="Shop only"
            />
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium">
              Name
              <input
                required
                value={fields.name}
                maxLength={PRODUCT_LIMITS.name}
                onChange={(event) => {
                  const name = event.target.value;
                  set("name", name);
                  if (!slugTouched) set("slug", slugify(name));
                }}
                className={fieldClass}
              />
              <p className={hintClass}>Product page title and shop card heading.</p>
              <FieldCharCount value={fields.name} max={PRODUCT_LIMITS.name} />
              {errors.name ? <p className={errorClass}>{errors.name}</p> : null}
            </label>
            <label className="text-sm font-medium">
              Sale price (₦)
              <input
                required
                inputMode="numeric"
                value={formatAmountInput(fields.priceNgn)}
                onChange={(event) => set("priceNgn", parseAmountInput(event.target.value))}
                className={fieldClass}
                placeholder="0"
              />
              <p className={hintClass}>What the customer pays now.</p>
              {errors.priceNgn ? <p className={errorClass}>{errors.priceNgn}</p> : null}
            </label>
            <div className="sm:col-span-2">
              {!showDiscount ? (
                <button
                  type="button"
                  onClick={() => setShowDiscount(true)}
                  className="text-sm font-semibold text-zinc-900 underline"
                >
                  + Add discount
                </button>
              ) : (
                <div className="space-y-3 rounded-lg border border-zinc-200 bg-zinc-50 p-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-zinc-800">Discount</p>
                    <button
                      type="button"
                      onClick={() => {
                        setShowDiscount(false);
                        set("compareAtNgn", 0);
                        set("promoLabel", "");
                        setErrors((current) => ({ ...current, compareAtNgn: undefined }));
                      }}
                      className="text-sm font-semibold text-zinc-600 underline"
                    >
                      Remove
                    </button>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="text-sm font-medium">
                      Compare-at price (₦)
                      <input
                        inputMode="numeric"
                        value={formatAmountInput(fields.compareAtNgn)}
                        onChange={(event) =>
                          set("compareAtNgn", parseAmountInput(event.target.value))
                        }
                        className={fieldClass}
                        placeholder="Original price"
                      />
                      <p className={hintClass}>
                        Original price shown with a slash when higher than the sale price.
                      </p>
                      {errors.compareAtNgn ? (
                        <p className={errorClass}>{errors.compareAtNgn}</p>
                      ) : null}
                    </label>
                    <div className="text-sm font-medium">
                      Discount
                      <div className="mt-1 flex h-[42px] items-center rounded-lg border border-zinc-200 bg-white px-3 text-sm font-semibold text-zinc-900">
                        {discountPreview.onSale
                          ? discountPreview.label
                          : "Enter a compare-at above the sale price"}
                      </div>
                      <p className={hintClass}>
                        Auto-calculated from sale price vs compare-at. Shown on shop cards
                        and the product page.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <label className="text-sm font-medium sm:col-span-2">
              Inventory (units in stock)
              <input
                required
                type="number"
                min={0}
                value={fields.stockQty}
                onChange={(event) => {
                  const stockQty = Math.max(0, Math.round(Number(event.target.value) || 0));
                  set("stockQty", stockQty);
                  set("available", stockQty > 0);
                }}
                className={fieldClass}
              />
              <p className={hintClass}>
                Drops when customers order. At 0, a live product shows Out of stock.
              </p>
              {errors.stockQty ? <p className={errorClass}>{errors.stockQty}</p> : null}
            </label>
            <div className="sm:col-span-2">
              <p className="text-sm font-medium">Category</p>
              <SiteSelect
                value={fields.categoryId}
                onChange={(value) => set("categoryId", value)}
                placeholder="Select a category"
                options={categories.map((category) => ({
                  value: category.id,
                  label: category.label,
                }))}
                className={fieldClass}
              />
              <p className={hintClass}>
                Used for shop filters (Everything / Heart & energy / etc.).
              </p>
              {errors.categoryId ? <p className={errorClass}>{errors.categoryId}</p> : null}
              {!creatingCategory ? (
                <button
                  type="button"
                  onClick={() => setCreatingCategory(true)}
                  className="mt-2 text-sm font-semibold text-zinc-900 underline"
                >
                  + Create new category
                </button>
              ) : (
                <div className="mt-3 space-y-3 rounded-lg border border-zinc-200 bg-zinc-50 p-3">
                  <p className="text-sm font-semibold text-zinc-800">New category</p>
                  <label className="block text-sm font-medium">
                    Name
                    <input
                      value={newCategoryLabel}
                      maxLength={PRODUCT_LIMITS.categoryLabel}
                      onChange={(event) => {
                        setNewCategoryLabel(event.target.value);
                        setErrors((current) => ({ ...current, newCategoryLabel: undefined }));
                      }}
                      className={fieldClass}
                      placeholder="e.g. Women's wellness"
                    />
                    <FieldCharCount value={newCategoryLabel} max={PRODUCT_LIMITS.categoryLabel} />
                    {errors.newCategoryLabel ? (
                      <p className={errorClass}>{errors.newCategoryLabel}</p>
                    ) : null}
                  </label>
                  <label className="block text-sm font-medium">
                    Short description
                    <input
                      value={newCategoryDescription}
                      maxLength={PRODUCT_LIMITS.categoryDescription}
                      onChange={(event) => setNewCategoryDescription(event.target.value)}
                      className={fieldClass}
                      placeholder="Shown under the category name on the shop"
                    />
                    <FieldCharCount
                      value={newCategoryDescription}
                      max={PRODUCT_LIMITS.categoryDescription}
                    />
                  </label>
                  <div>
                    <p className="text-sm font-medium">Icon</p>
                    <SiteSelect
                      value={newCategoryIcon}
                      onChange={(value) => setNewCategoryIcon(value as ShopCategoryIcon)}
                      options={CATEGORY_ICON_OPTIONS.map((option) => ({
                        value: option.value,
                        label: option.label,
                      }))}
                      className={fieldClass}
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={categoryPending}
                      onClick={() => void createCategory()}
                      className="rounded-lg bg-zinc-950 px-3 py-2 text-sm font-semibold text-white soft-press disabled:opacity-60"
                    >
                      {categoryPending ? "Creating…" : "Create category"}
                    </button>
                    <button
                      type="button"
                      disabled={categoryPending}
                      onClick={() => {
                        setCreatingCategory(false);
                        setNewCategoryLabel("");
                        setNewCategoryDescription("");
                        setNewCategoryIcon("leaf");
                        setErrors((current) => ({ ...current, newCategoryLabel: undefined }));
                      }}
                      className="rounded-lg border border-zinc-300 px-3 py-2 text-sm font-semibold text-zinc-700 soft-press"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Listing copy</h3>
          <label className="mt-3 block text-sm font-medium">
            URL link
            <input
              required
              value={fields.slug}
              maxLength={PRODUCT_LIMITS.slug}
              disabled={mode === "edit"}
              onChange={(event) => {
                setSlugTouched(true);
                set("slug", slugify(event.target.value));
              }}
              className={`${fieldClass} disabled:bg-zinc-50 disabled:text-zinc-500`}
            />
            <p className={hintClass}>/order/{fields.slug || "…"}</p>
            <FieldCharCount value={fields.slug} max={PRODUCT_LIMITS.slug} />
            {errors.slug ? <p className={errorClass}>{errors.slug}</p> : null}
          </label>
          <label className="mt-3 block text-sm font-medium">
            Subtitle
            <input
              value={fields.subtitle}
              maxLength={PRODUCT_LIMITS.subtitle}
              onChange={(event) => set("subtitle", event.target.value)}
              className={fieldClass}
            />
            <p className={hintClass}>Shown under the name on the shop card and product page.</p>
            <FieldCharCount value={fields.subtitle} max={PRODUCT_LIMITS.subtitle} />
          </label>
          <label className="mt-3 block text-sm font-medium">
            Brand
            <input
              value={fields.brand}
              maxLength={PRODUCT_LIMITS.brand}
              onChange={(event) => set("brand", event.target.value)}
              placeholder="New Leaf Products"
              className={fieldClass}
            />
            <p className={hintClass}>Optional. Appears on the shop card and product details.</p>
            <FieldCharCount value={fields.brand} max={PRODUCT_LIMITS.brand} />
          </label>
          <label className="mt-3 block text-sm font-medium">
            Tagline
            <input
              value={fields.tagline}
              maxLength={PRODUCT_LIMITS.tagline}
              onChange={(event) => set("tagline", event.target.value)}
              className={fieldClass}
            />
            <FieldCharCount value={fields.tagline} max={PRODUCT_LIMITS.tagline} />
            {errors.tagline ? <p className={errorClass}>{errors.tagline}</p> : null}
          </label>
          <label className="mt-3 block text-sm font-medium">
            Intro
            <textarea
              value={fields.detailIntro}
              maxLength={PRODUCT_LIMITS.detailIntro}
              onChange={(event) => set("detailIntro", event.target.value)}
              rows={4}
              className={fieldClass}
            />
            <p className={hintClass}>Used for SEO description and product overview.</p>
            <FieldCharCount value={fields.detailIntro} max={PRODUCT_LIMITS.detailIntro} />
          </label>
        </section>

        <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
                Variants
              </h3>
              <p className={hintClass}>
                Optional. Add strength (mg), color, size, or a custom option customers can pick.
              </p>
            </div>
            {variantDrafts.length < PRODUCT_LIMITS.variantsMax ? (
              <button
                type="button"
                onClick={() =>
                  setVariantDrafts((current) => [
                    ...current,
                    {
                      id: `variant-${Date.now()}`,
                      key: "mg",
                      label: "Strength (mg)",
                      optionsText: "",
                    },
                  ])
                }
                className="text-sm font-semibold text-zinc-900 underline"
              >
                + Add variant
              </button>
            ) : null}
          </div>
          {variantDrafts.length === 0 ? (
            <p className="mt-3 text-sm text-zinc-500">No variants — customers order the product as listed.</p>
          ) : (
            <div className="mt-3 space-y-3">
              {variantDrafts.map((draft) => (
                <div
                  key={draft.id}
                  className="space-y-3 rounded-lg border border-zinc-200 bg-zinc-50 p-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-zinc-800">Variant</p>
                    <button
                      type="button"
                      onClick={() =>
                        setVariantDrafts((current) => current.filter((item) => item.id !== draft.id))
                      }
                      className="text-sm font-semibold text-zinc-600 underline"
                    >
                      Remove
                    </button>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <p className="text-sm font-medium">Type</p>
                      <SiteSelect
                        value={
                          VARIANT_KIND_PRESETS.some((preset) => preset.key === draft.key)
                            ? draft.key
                            : "custom"
                        }
                        onChange={(value) => {
                          setVariantDrafts((current) =>
                            current.map((item) => {
                              if (item.id !== draft.id) return item;
                              if (value === "custom") {
                                return { ...item, key: "custom", label: item.label || "Custom" };
                              }
                              const preset = VARIANT_KIND_PRESETS.find((row) => row.key === value);
                              return {
                                ...item,
                                key: value,
                                label: preset?.label || item.label,
                              };
                            }),
                          );
                        }}
                        options={[
                          ...VARIANT_KIND_PRESETS.map((preset) => ({
                            value: preset.key,
                            label: preset.label,
                          })),
                          { value: "custom", label: "Custom" },
                        ]}
                        className={fieldClass}
                      />
                    </div>
                    <label className="text-sm font-medium">
                      Label
                      <input
                        value={draft.label}
                        maxLength={PRODUCT_LIMITS.variantLabel}
                        onChange={(event) =>
                          setVariantDrafts((current) =>
                            current.map((item) =>
                              item.id === draft.id ? { ...item, label: event.target.value } : item,
                            ),
                          )
                        }
                        className={fieldClass}
                        placeholder="e.g. Strength (mg)"
                      />
                      <FieldCharCount value={draft.label} max={PRODUCT_LIMITS.variantLabel} />
                    </label>
                    <label className="text-sm font-medium sm:col-span-2">
                      Options
                      <input
                        value={draft.optionsText}
                        maxLength={PRODUCT_LIMITS.variantOptionsText}
                        onChange={(event) =>
                          setVariantDrafts((current) =>
                            current.map((item) =>
                              item.id === draft.id
                                ? { ...item, optionsText: event.target.value }
                                : item,
                            ),
                          )
                        }
                        className={fieldClass}
                        placeholder="e.g. 100mg, 200mg"
                      />
                      <p className={hintClass}>Comma-separated choices customers can select.</p>
                      <FieldCharCount
                        value={draft.optionsText}
                        max={PRODUCT_LIMITS.variantOptionsText}
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Specs</h3>
              <p className={hintClass}>Bullet list on the product page. First line also previews on the shop card.</p>
            </div>
          </div>
          <ul className="mt-3 space-y-2">
            {fields.specs.map((spec, index) => (
              <li key={`spec-${index}`} className="space-y-1">
                <div className="flex items-center gap-2">
                  <input
                    value={spec}
                    maxLength={PRODUCT_LIMITS.spec}
                    onChange={(event) => updateSpec(index, event.target.value)}
                    className={fieldClass + " mt-0"}
                    aria-label={`Spec ${index + 1}`}
                  />
                  <button
                    type="button"
                    onClick={() => removeSpec(index)}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-300 text-lg font-semibold text-zinc-600 soft-press hover:bg-zinc-50"
                    aria-label={`Remove spec ${index + 1}`}
                  >
                    ×
                  </button>
                </div>
                <FieldCharCount value={spec} max={PRODUCT_LIMITS.spec} />
              </li>
            ))}
          </ul>
          <div className="mt-3 flex items-center gap-2">
            <input
              value={draftSpec}
              maxLength={PRODUCT_LIMITS.spec}
              onChange={(event) => setDraftSpec(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addSpec();
                }
              }}
              placeholder="e.g. 120 capsules per bottle"
              className={fieldClass + " mt-0"}
              disabled={fields.specs.length >= PRODUCT_LIMITS.specsMax}
            />
            <button
              type="button"
              onClick={addSpec}
              disabled={fields.specs.length >= PRODUCT_LIMITS.specsMax}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-zinc-950 text-xl font-semibold text-white soft-press disabled:opacity-50"
              aria-label="Add spec"
            >
              +
            </button>
          </div>
          <p className={hintClass}>
            {fields.specs.length}/{PRODUCT_LIMITS.specsMax} specs
          </p>
          {errors.specs ? <p className={errorClass}>{errors.specs}</p> : null}
        </section>

        <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Media & notes</h3>
          <p className={hintClass + " mt-1"}>
            Click the image preview or “Choose file” to pick from your computer. Uploads go to Cloudinary
            when configured (Account → Integrations); otherwise they save under /uploads. You can also
            paste a path or URL.
          </p>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <ImagePickerField
              label="Main image"
              value={fields.image}
              onChange={(value) => set("image", value)}
              placeholder="/images/CoQ10.jpeg"
              previewAlt={fields.imageAlt || fields.name || "Product"}
            />
            <ImagePickerField
              label="Lifestyle image"
              value={fields.lifestyleImage}
              onChange={(value) => set("lifestyleImage", value)}
              placeholder="/images/thruxta.png"
              hint="Optional second photo on the product page (leave blank to hide)."
              previewAlt={`${fields.name || "Product"} lifestyle`}
            />
            <label className="text-sm font-medium sm:col-span-2">
              Image description
              <input
                value={fields.imageAlt}
                maxLength={PRODUCT_LIMITS.imageAlt}
                onChange={(event) => set("imageAlt", event.target.value)}
                className={fieldClass}
              />
              <FieldCharCount value={fields.imageAlt} max={PRODUCT_LIMITS.imageAlt} />
            </label>
          </div>
          <label className="mt-3 block text-sm font-medium">
            Stock note
            <input
              value={fields.stockNote}
              maxLength={PRODUCT_LIMITS.stockNote}
              onChange={(event) => set("stockNote", event.target.value)}
              className={fieldClass}
            />
            <p className={hintClass}>Shown with Out of stock on the product page and in follow-up notes.</p>
            <FieldCharCount value={fields.stockNote} max={PRODUCT_LIMITS.stockNote} />
          </label>
        </section>

        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-zinc-200 bg-white px-5 py-4 shadow-sm">
          <button
            type="submit"
            disabled={pending}
            className="rounded-lg bg-zinc-950 px-4 py-2.5 text-sm font-semibold text-white soft-press disabled:opacity-60"
          >
            {mode === "create" ? "Add product" : "Save product"}
          </button>
          <Link href="/admin/products" className="text-sm font-semibold text-zinc-600 underline">
            Back to products
          </Link>
          {mode === "edit" ? (
            <button
              type="button"
              disabled={pending}
              onClick={() => setConfirmDelete(true)}
              className="ml-auto text-sm font-semibold text-red-600 soft-press"
            >
              Delete product
            </button>
          ) : null}
          {message ? <p className="text-sm text-zinc-600">{message}</p> : null}
        </div>
      </form>

      <ConfirmDialog
        open={confirmSave}
        title={mode === "create" ? "Add this product?" : "Save product changes?"}
        body={
          live
            ? `${fields.name || "This product"} will show on the shop and product page.`
            : `${fields.name || "This product"} stays in draft and will not show on the site.`
        }
        confirmLabel={mode === "create" ? "Add product" : "Save changes"}
        pending={pending}
        result={saveResult}
        onCancel={closeSaveDialog}
        onConfirm={() => void save()}
      />
      <ConfirmDialog
        open={confirmDelete}
        title="Delete product?"
        body={`${fields.name} will leave the shop. This cannot be undone from here.`}
        confirmLabel="Delete product"
        tone="danger"
        pending={pending}
        result={deleteResult}
        onCancel={closeDeleteDialog}
        onConfirm={() => void remove()}
      />
    </>
  );
}

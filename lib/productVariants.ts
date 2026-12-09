import { PRODUCT_LIMITS } from "@/lib/fieldLimits";

export type ProductVariant = {
  key: string;
  label: string;
  options: string[];
};

export const VARIANT_KIND_PRESETS = [
  { key: "mg", label: "Strength (mg)" },
  { key: "color", label: "Color" },
  { key: "size", label: "Size" },
] as const;

export function parseProductVariants(raw: unknown): ProductVariant[] {
  let parsed: unknown = raw;
  if (typeof raw === "string") {
    try {
      parsed = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(parsed)) return [];
  const variants: ProductVariant[] = [];
  for (const item of parsed) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const key =
      typeof row.key === "string" ? row.key.trim().slice(0, PRODUCT_LIMITS.variantLabel) : "";
    const label =
      typeof row.label === "string"
        ? row.label.trim().slice(0, PRODUCT_LIMITS.variantLabel)
        : "";
    const options = Array.isArray(row.options)
      ? row.options
          .map((option) =>
            typeof option === "string" ? option.trim().slice(0, PRODUCT_LIMITS.variantOption) : "",
          )
          .filter(Boolean)
      : [];
    if (!key || !label || options.length === 0) continue;
    variants.push({ key, label, options: Array.from(new Set(options)) });
    if (variants.length >= PRODUCT_LIMITS.variantsMax) break;
  }
  return variants;
}

export function formatVariantSelection(selection: Record<string, string>): string {
  return Object.values(selection)
    .map((value) => value.trim())
    .filter(Boolean)
    .join(" · ");
}

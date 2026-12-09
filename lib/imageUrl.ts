/** Default delivery widths by use case (Cloudinary `c_limit` — never upscales). */
export const IMAGE_WIDTH = {
  thumb: 320,
  card: 800,
  detail: 1200,
  hero: 1920,
  logo: 320,
} as const;

/** Old filenames with spaces → stable public paths. */
const LEGACY_IMAGE_PATHS: Record<string, string> = {
  "/images/Romantic Wellness Supplement Bedroom Ad.png": "/images/home-hero.png",
  "/images/Tender Lime-Green Bedside Embrace.png": "/images/shop-hero.png",
  "/images/THRUXTA VITALS Neon Pulse Logo.png": "/images/thruxta-vitals-neon-pulse-logo.png",
  "/images/THRUXTA%20VITALS%20Neon%20Pulse%20Logo.png": "/images/thruxta-vitals-neon-pulse-logo.png",
};

const CLOUDINARY_UPLOAD =
  /^(https?:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/i;

function isVersionSegment(segment: string): boolean {
  return /^v\d+$/i.test(segment);
}

/** Drop an existing transformation segment so we can apply a fresh delivery transform. */
function stripCloudinaryTransforms(rest: string): string {
  const parts = rest.split("/");
  if (parts.length < 2) return rest;
  const first = parts[0] ?? "";
  if (isVersionSegment(first)) return rest;
  // Transform segments look like f_auto,q_auto,w_800 — not a plain folder name alone.
  if (first.includes(",") || /_(?:auto|\d+)/.test(first)) {
    return parts.slice(1).join("/");
  }
  return rest;
}

/** Encode local path segments so spaces/special chars don't break <Image>/CDN. */
export function safeLocalImageSrc(src: string): string {
  const trimmed = src.trim();
  if (!trimmed || /^https?:\/\//i.test(trimmed) || trimmed.startsWith("data:")) {
    return trimmed;
  }
  return trimmed
    .split("/")
    .map((segment, index) => {
      if (!segment && index === 0) return "";
      try {
        return encodeURIComponent(decodeURIComponent(segment));
      } catch {
        return encodeURIComponent(segment);
      }
    })
    .join("/");
}

/**
 * Rewrite Cloudinary delivery URLs for fast loads (format/quality auto + max width).
 * Local `/images/...` and `/uploads/...` paths are percent-encoded for safe delivery.
 */
export function optimizedImageSrc(
  src: string,
  options?: { width?: number; quality?: number | "auto" },
): string {
  let trimmed = src.trim();
  if (!trimmed) return trimmed;
  trimmed = LEGACY_IMAGE_PATHS[trimmed] || trimmed;

  const match = trimmed.match(CLOUDINARY_UPLOAD);
  if (!match) return safeLocalImageSrc(trimmed);

  const width = Math.max(1, Math.min(options?.width ?? IMAGE_WIDTH.detail, 2400));
  const quality = options?.quality ?? "auto";
  const qPart = quality === "auto" ? "auto" : String(quality);
  const prefix = match[1];
  const rest = stripCloudinaryTransforms(match[2] ?? "");
  const transform = `f_auto,q_${qPart},c_limit,w_${width}`;
  return `${prefix}${transform}/${rest}`;
}

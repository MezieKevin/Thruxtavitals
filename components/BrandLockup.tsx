import { VitalityIcon } from "@/components/VitalityIcon";
import { BRAND_LOGO_SRC } from "@/lib/brand";
import { getSiteCopy } from "@/lib/catalog";
import { isCmsPreview } from "@/lib/cms";
import { IMAGE_WIDTH, optimizedImageSrc } from "@/lib/imageUrl";
import { brandParts } from "@/lib/siteCopy";

export async function BrandLockup({
  className,
  accentClassName = "text-accent-outlined",
  variant = "header",
}: {
  className?: string;
  accentClassName?: string;
  variant?: "header" | "footer";
}) {
  const [copy, cms] = await Promise.all([getSiteCopy(), isCmsPreview()]);
  const logo = copy.logoImage.trim();
  const src = logo || BRAND_LOGO_SRC;
  const mark = cms
    ? {
        "data-cms": logo || src ? "logoImage" : "brandName",
        "data-cms-group": "settings",
        ...(logo || src ? { "data-cms-value": src } : {}),
      }
    : {};

  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- admin-supplied logo path or URL
      <img
        src={optimizedImageSrc(src, { width: IMAGE_WIDTH.logo })}
        alt={copy.brandName}
        className={`${variant === "footer" ? "h-11" : "h-8"} w-auto ${className ?? ""}`}
        {...mark}
      />
    );
  }

  const { lead, accent } = brandParts(copy.brandName);
  return (
    <span className={`inline-flex items-center gap-2 ${className ?? ""}`} {...mark}>
      <VitalityIcon className="h-6 w-6 shrink-0 text-[#c9fa49]" />
      <span>
        {lead}
        {accent ? <span className={accentClassName}>{lead ? ` ${accent}` : accent}</span> : null}
      </span>
    </span>
  );
}

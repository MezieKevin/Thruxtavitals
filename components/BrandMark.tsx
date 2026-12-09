import { VitalityIcon } from "@/components/VitalityIcon";
import { BRAND_LOGO_SRC, BRAND_NAME } from "@/lib/brand";

type Props = {
  /** Full lockup image, icon-only, or icon + wordmark text. */
  variant?: "logo" | "icon" | "lockup";
  className?: string;
  iconClassName?: string;
  logoClassName?: string;
  invert?: boolean;
  alt?: string;
};

/** Shared brand mark — vitality icon and/or Neon Pulse logo. */
export function BrandMark({
  variant = "lockup",
  className = "",
  iconClassName = "h-7 w-7 text-[#c9fa49]",
  logoClassName = "h-9 w-auto",
  invert = false,
  alt = BRAND_NAME,
}: Props) {
  if (variant === "icon") {
    return (
      <span className={`inline-flex items-center ${className}`}>
        <VitalityIcon className={iconClassName} title={alt} />
      </span>
    );
  }

  if (variant === "logo") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={BRAND_LOGO_SRC} alt={alt} className={`${logoClassName} ${className}`} />
    );
  }

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <VitalityIcon className={iconClassName} />
      <span
        className={`text-sm font-semibold tracking-[0.14em] uppercase ${
          invert ? "text-white" : "text-black"
        }`}
      >
        {BRAND_NAME}
      </span>
    </span>
  );
}

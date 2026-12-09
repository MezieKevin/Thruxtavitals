import { SiteImage } from "@/components/SiteImage";
import { getSiteCopy } from "@/lib/catalog";
import { isCmsPreview } from "@/lib/cms";
import { IMAGE_WIDTH } from "@/lib/imageUrl";
import { SITE_COPY_DEFAULTS, type SiteCopyKey } from "@/lib/siteCopy";

export async function CmsImage({
  id,
  alt,
  className,
  fill = false,
  priority = false,
  sizes,
  width,
  height,
}: {
  id: SiteCopyKey;
  alt: string;
  className?: string;
  fill?: boolean;
  priority?: boolean;
  sizes?: string;
  width?: number;
  height?: number;
}) {
  const [copy, cms] = await Promise.all([getSiteCopy(), isCmsPreview()]);
  const src = (copy[id] || SITE_COPY_DEFAULTS[id] || "").trim();
  if (!src) return null;

  const image = fill ? (
    <SiteImage
      src={src}
      alt={alt}
      fill
      priority={priority}
      sizes={sizes}
      className={className}
      deliveryWidth={IMAGE_WIDTH.hero}
    />
  ) : (
    <SiteImage
      src={src}
      alt={alt}
      width={width ?? 800}
      height={height ?? 1000}
      priority={priority}
      sizes={sizes}
      className={className}
      deliveryWidth={width && width < 500 ? IMAGE_WIDTH.logo : IMAGE_WIDTH.detail}
    />
  );

  if (!cms) return image;

  if (fill) {
    return (
      <span
        className="absolute inset-0 z-[1] block cursor-pointer"
        data-cms={id}
        data-cms-group="page"
        data-cms-value={src}
      >
        {image}
      </span>
    );
  }

  return (
    <span data-cms={id} data-cms-group="page" data-cms-value={src} className="inline-block cursor-pointer">
      {image}
    </span>
  );
}

import Image, { type ImageProps } from "next/image";
import { IMAGE_WIDTH, optimizedImageSrc } from "@/lib/imageUrl";

type SiteImageProps = Omit<ImageProps, "src"> & {
  src: string;
  /** Max delivery width for Cloudinary (ignored for local paths). */
  deliveryWidth?: number;
};

function inferWidth(props: {
  deliveryWidth?: number;
  width?: ImageProps["width"];
  fill?: boolean;
  sizes?: string;
}): number {
  if (props.deliveryWidth) return props.deliveryWidth;
  if (typeof props.width === "number" && props.width > 0) {
    return Math.min(Math.round(props.width * 2), IMAGE_WIDTH.hero);
  }
  if (props.fill && props.sizes) {
    if (props.sizes.includes("100vw") || props.sizes.includes("100dvw")) {
      return IMAGE_WIDTH.hero;
    }
    if (props.sizes.includes("50vw")) return IMAGE_WIDTH.detail;
    if (props.sizes.includes("300px") || props.sizes.includes("280px")) {
      return IMAGE_WIDTH.card;
    }
  }
  return props.fill ? IMAGE_WIDTH.detail : IMAGE_WIDTH.card;
}

/** next/image wrapper that compresses/scales Cloudinary URLs on delivery. */
export function SiteImage({
  src,
  deliveryWidth,
  alt,
  unoptimized,
  ...rest
}: SiteImageProps) {
  const width = inferWidth({
    deliveryWidth,
    width: rest.width,
    fill: rest.fill,
    sizes: rest.sizes,
  });
  const optimized = optimizedImageSrc(src, { width });
  const isCloudinary = /res\.cloudinary\.com/i.test(optimized);
  // Cloudinary already serves f_auto/q_auto/w_*; skip Next's optimizer to avoid a second hop.
  return (
    <Image src={optimized} alt={alt} unoptimized={Boolean(unoptimized || isCloudinary)} {...rest} />
  );
}

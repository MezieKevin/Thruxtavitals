/** Strict magic-byte checks so Content-Type spoofing cannot upload non-images. */

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export function allowedImageMime(mime: string): boolean {
  return ALLOWED.has(mime);
}

export function detectImageMime(buffer: Buffer): string | null {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "image/jpeg";
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }
  if (buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x38) {
    return "image/gif";
  }
  if (
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

export function assertSafeImage(fileType: string, buffer: Buffer): string | null {
  if (!allowedImageMime(fileType)) {
    return "Use a JPG, PNG, WebP, or GIF image";
  }
  const detected = detectImageMime(buffer);
  if (!detected) return "File content is not a valid image";
  if (detected !== fileType) return "File type does not match image content";
  return null;
}

import { randomBytes } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { getCloudinaryConfig, uploadImageToCloudinary } from "@/lib/cloudinary";
import { assertSafeImage } from "@/lib/imageMagic";
import { logError } from "@/lib/logError";
import { guardWrite } from "@/lib/requestGuard";

const MAX_BYTES = 8 * 1024 * 1024;
const EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

export async function GET() {
  const config = await getCloudinaryConfig();
  return NextResponse.json({
    ok: true,
    configured: Boolean(config),
  });
}

async function saveLocal(file: File, buffer: Buffer): Promise<string> {
  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  await mkdir(uploadsDir, { recursive: true });
  const ext = EXT[file.type] || path.extname(file.name) || ".jpg";
  const name = `${Date.now()}-${randomBytes(4).toString("hex")}${ext}`;
  await writeFile(path.join(uploadsDir, name), buffer);
  return `/uploads/${name}`;
}

export async function POST(request: Request) {
  const blocked = await guardWrite(request, "admin", "upload", MAX_BYTES);
  if (blocked) return blocked;

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid upload" }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, error: "Choose an image file" }, { status: 400 });
  }
  if (file.size <= 0 || file.size > MAX_BYTES) {
    return NextResponse.json({ ok: false, error: "Image must be under 8MB" }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const mimeError = assertSafeImage(file.type, buffer);
  if (mimeError) {
    return NextResponse.json({ ok: false, error: mimeError }, { status: 400 });
  }
  const config = await getCloudinaryConfig();
  let cloudinaryWarning: string | undefined;

  if (config) {
    try {
      const uploaded = await uploadImageToCloudinary(
        buffer,
        file.name || "upload.jpg",
        file.type,
      );
      return NextResponse.json({
        ok: true,
        url: uploaded.url,
        publicId: uploaded.publicId,
        storage: "cloudinary",
      });
    } catch (error) {
      const detail = logError("admin.upload.cloudinary", error, {
        fileName: file.name,
        fileType: file.type,
        fileSize: file.size,
      });
      // Fall through to local disk so editing is not blocked when Cloudinary is down.
      cloudinaryWarning = `Cloudinary failed (${detail}) — saved to /uploads on this server instead.`;
    }
  }

  try {
    const url = await saveLocal(file, buffer);
    return NextResponse.json({
      ok: true,
      url,
      storage: "local",
      warning: cloudinaryWarning,
    });
  } catch (error) {
    const detail = logError("admin.upload.local", error, {
      fileName: file.name,
      fileType: file.type,
      fileSize: file.size,
    });
    return NextResponse.json(
      {
        ok: false,
        error: `Could not save image: ${detail}. Add Cloudinary under Account → Integrations, or check disk permissions.`,
      },
      { status: 500 },
    );
  }
}

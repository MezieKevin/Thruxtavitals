import { createHash } from "crypto";
import { getAppSetting } from "@/lib/appSettings";
import { cloudinaryFolder } from "@/lib/runtimeEnv";

export async function getCloudinaryConfig() {
  const cloudName = await getAppSetting("cloudinary_cloud_name");
  const apiKey = await getAppSetting("cloudinary_api_key");
  const apiSecret = await getAppSetting("cloudinary_api_secret");
  if (!cloudName || !apiKey || !apiSecret) return null;
  return { cloudName, apiKey, apiSecret };
}

function signParams(params: Record<string, string>, apiSecret: string): string {
  const payload = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return createHash("sha1").update(`${payload}${apiSecret}`).digest("hex");
}

export async function uploadImageToCloudinary(
  file: Buffer,
  filename: string,
  contentType: string,
): Promise<{ url: string; publicId: string }> {
  const config = await getCloudinaryConfig();
  if (!config) {
    throw new Error("Add Cloudinary credentials under Admin → Account → Integrations");
  }

  const timestamp = String(Math.floor(Date.now() / 1000));
  const folder = cloudinaryFolder();
  // Cap stored originals so admin uploads are not multi‑MB by default.
  const transformation = "c_limit,w_2400,q_auto:good";
  const params = { folder, timestamp, transformation };
  const signature = signParams(params, config.apiSecret);

  const form = new FormData();
  form.append("file", new Blob([new Uint8Array(file)], { type: contentType }), filename);
  form.append("api_key", config.apiKey);
  form.append("timestamp", timestamp);
  form.append("folder", folder);
  form.append("transformation", transformation);
  form.append("signature", signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${config.cloudName}/image/upload`,
    { method: "POST", body: form },
  );
  const data = (await response.json()) as {
    secure_url?: string;
    public_id?: string;
    error?: { message?: string };
  };
  if (!response.ok || !data.secure_url) {
    throw new Error(data.error?.message || "Cloudinary upload failed");
  }
  return { url: data.secure_url, publicId: data.public_id || "" };
}

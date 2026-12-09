import { siteUrl } from "@/lib/siteUrl";

export type AppRuntimeEnv = "local" | "production";

/** Prefer APP_ENV; otherwise infer from SITE_URL host. */
export function appEnv(): AppRuntimeEnv {
  const raw = process.env.APP_ENV?.trim().toLowerCase();
  if (raw === "production" || raw === "prod") return "production";
  if (raw === "local" || raw === "development" || raw === "dev") return "local";

  try {
    const host = new URL(siteUrl()).hostname;
    if (host === "localhost" || host === "127.0.0.1" || host.endsWith(".local")) {
      return "local";
    }
  } catch {
    /* ignore invalid SITE_URL */
  }

  return process.env.NODE_ENV === "production" ? "production" : "local";
}

export function isLocalRuntime(): boolean {
  return appEnv() === "local";
}

/** Opt-in for real SMTP / WhatsApp from a local machine. */
export function allowLocalOutbound(): boolean {
  return process.env.ALLOW_LOCAL_OUTBOUND === "1";
}

export function shouldSendOutbound(): boolean {
  return !isLocalRuntime() || allowLocalOutbound();
}

/** Keeps shared Cloudinary accounts from mixing local and production assets. */
export function cloudinaryFolder(): string {
  return `thruxta-vitals/${appEnv()}`;
}

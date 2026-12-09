import { prisma } from "@/lib/db";
import { decryptSecret, encryptSecret, isEncryptedSecret } from "@/lib/secrets";

export const APP_SETTING_KEYS = [
  "whatsapp_token",
  "whatsapp_phone_number_id",
  "whatsapp_notify_to",
  "whatsapp_order_template",
  "whatsapp_order_template_lang",
  "email_provider",
  "brevo_api_key",
  "smtp_host",
  "smtp_port",
  "smtp_user",
  "smtp_pass",
  "mail_from",
  "admin_notify_email",
  "cloudinary_cloud_name",
  "cloudinary_api_key",
  "cloudinary_api_secret",
] as const;

export type AppSettingKey = (typeof APP_SETTING_KEYS)[number];

const SECRET_KEYS = new Set<AppSettingKey>([
  "whatsapp_token",
  "brevo_api_key",
  "smtp_pass",
  "cloudinary_api_key",
  "cloudinary_api_secret",
]);

const ENV_FALLBACK: Record<AppSettingKey, string | undefined> = {
  whatsapp_token: process.env.WHATSAPP_TOKEN,
  whatsapp_phone_number_id: process.env.WHATSAPP_PHONE_NUMBER_ID,
  whatsapp_notify_to: process.env.WHATSAPP_NOTIFY_TO,
  whatsapp_order_template: process.env.WHATSAPP_ORDER_TEMPLATE,
  whatsapp_order_template_lang: process.env.WHATSAPP_ORDER_TEMPLATE_LANG,
  email_provider: process.env.EMAIL_PROVIDER,
  brevo_api_key: process.env.BREVO_API_KEY,
  smtp_host: process.env.SMTP_HOST,
  smtp_port: process.env.SMTP_PORT,
  smtp_user: process.env.SMTP_USER,
  smtp_pass: process.env.SMTP_PASS,
  mail_from: process.env.MAIL_FROM,
  admin_notify_email: process.env.ADMIN_EMAIL,
  cloudinary_cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  cloudinary_api_key: process.env.CLOUDINARY_API_KEY,
  cloudinary_api_secret: process.env.CLOUDINARY_API_SECRET,
};

export function isSecretSetting(key: AppSettingKey): boolean {
  return SECRET_KEYS.has(key);
}

function decodeStored(key: AppSettingKey, value: string): string {
  if (!value) return "";
  if (!isSecretSetting(key)) return value;
  return decryptSecret(value);
}

export async function getAppSetting(key: AppSettingKey): Promise<string> {
  try {
    const row = await prisma.appSetting.findUnique({ where: { key } });
    if (row?.value.trim()) return decodeStored(key, row.value.trim());
  } catch {
    // table may not exist yet during first boot
  }
  return ENV_FALLBACK[key]?.trim() || "";
}

export async function getAppSettings(): Promise<Record<AppSettingKey, string>> {
  const out = {} as Record<AppSettingKey, string>;
  for (const key of APP_SETTING_KEYS) {
    out[key] = await getAppSetting(key);
  }
  return out;
}

export async function setAppSettings(
  patch: Partial<Record<AppSettingKey, string>>,
): Promise<{ changedSecrets: AppSettingKey[] }> {
  const changedSecrets: AppSettingKey[] = [];
  for (const key of APP_SETTING_KEYS) {
    if (!(key in patch)) continue;
    const value = patch[key] ?? "";
    if (isSecretSetting(key) && value === "") continue;
    const stored = isSecretSetting(key) ? encryptSecret(value) : value;
    if (isSecretSetting(key)) changedSecrets.push(key);
    // Re-encrypt plaintext leftovers on write
    await prisma.appSetting.upsert({
      where: { key },
      create: { key, value: stored },
      update: { value: stored },
    });
  }
  return { changedSecrets };
}

/** One-time migrate: encrypt any plaintext secrets still in the DB. */
export async function migrateEncryptSecrets(): Promise<number> {
  let count = 0;
  for (const key of APP_SETTING_KEYS) {
    if (!isSecretSetting(key)) continue;
    const row = await prisma.appSetting.findUnique({ where: { key } });
    if (!row?.value || isEncryptedSecret(row.value)) continue;
    await prisma.appSetting.update({
      where: { key },
      data: { value: encryptSecret(row.value) },
    });
    count += 1;
  }
  return count;
}

export function settingHint(value: string): string {
  if (!value) return "";
  if (value.length <= 4) return "••••";
  return `••••${value.slice(-4)}`;
}

import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  APP_SETTING_KEYS,
  getAppSettings,
  isSecretSetting,
  setAppSettings,
  settingHint,
  type AppSettingKey,
} from "@/lib/appSettings";
import { writeAudit } from "@/lib/audit";
import { guardWrite } from "@/lib/requestGuard";
import { ADMIN_COOKIE, readAdminSession } from "@/lib/session";

export async function GET() {
  const settings = await getAppSettings();
  const payload: Record<string, string | boolean> = {};
  for (const key of APP_SETTING_KEYS) {
    const value = settings[key];
    if (isSecretSetting(key)) {
      payload[`${key}_set`] = Boolean(value);
      payload[`${key}_hint`] = settingHint(value);
      payload[key] = "";
    } else {
      payload[key] = value;
    }
  }
  return NextResponse.json({ ok: true, settings: payload });
}

export async function PATCH(request: Request) {
  const blocked = await guardWrite(request, "admin");
  if (blocked) return blocked;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const patch: Partial<Record<AppSettingKey, string>> = {};
  const touched: string[] = [];
  for (const key of APP_SETTING_KEYS) {
    if (!(key in body)) continue;
    const value = typeof body[key] === "string" ? body[key].trim() : "";
    patch[key] = value;
    if (!(isSecretSetting(key) && value === "")) touched.push(key);
  }

  const { changedSecrets } = await setAppSettings(patch);
  const jar = await cookies();
  const session = await readAdminSession(jar.get(ADMIN_COOKIE)?.value);
  await writeAudit({
    actor: session?.email || "admin",
    action: "admin.integrations.update",
    meta: {
      keys: touched,
      secretsUpdated: changedSecrets,
    },
    request,
  });
  return NextResponse.json({ ok: true });
}

import { isLocalRuntime } from "@/lib/runtimeEnv";

type AdminSetupFlags = {
  onboardingComplete: boolean;
  mustChangePassword: boolean;
  totpEnabled: boolean;
};

/** True until password change + (production) 2FA are finished. */
export function adminRequiresSetup(admin: AdminSetupFlags): boolean {
  if (admin.mustChangePassword) return true;
  if (!admin.onboardingComplete) return true;
  if (!isLocalRuntime() && !admin.totpEnabled) return true;
  return false;
}

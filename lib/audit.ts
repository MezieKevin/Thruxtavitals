import { prisma } from "@/lib/db";
import { clientIp } from "@/lib/rateLimit";

export async function writeAudit(input: {
  actor: string;
  action: string;
  meta?: Record<string, unknown>;
  request?: Request;
  ip?: string;
}) {
  try {
    const ip =
      input.ip ||
      (input.request ? clientIp(input.request) : "") ||
      "";
    await prisma.auditLog.create({
      data: {
        actor: input.actor.slice(0, 200),
        action: input.action.slice(0, 120),
        meta: JSON.stringify(input.meta || {}).slice(0, 4000),
        ip: ip.slice(0, 80),
      },
    });
  } catch {
    // never block the primary action on audit failure
  }
}

import { randomBytes } from "crypto";
import { prisma } from "@/lib/db";
import { siteUrl } from "@/lib/siteUrl";

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function isMarketingOptedOut(email: string): Promise<boolean> {
  const key = normalizeEmail(email);
  if (!key) return false;
  const row = await prisma.marketingOptOut.findUnique({ where: { email: key } });
  return Boolean(row);
}

/** Ensures a stable unsubscribe token exists for this address. */
export async function marketingUnsubscribeUrl(email: string): Promise<string> {
  const key = normalizeEmail(email);
  const optedOut = await prisma.marketingOptOut.findUnique({ where: { email: key } });
  if (optedOut) {
    return `${siteUrl()}/unsubscribe/${optedOut.token}`;
  }

  await prisma.marketingUnsubscribeToken.upsert({
    where: { email: key },
    create: { email: key, token: randomBytes(24).toString("hex") },
    update: {},
  });
  const row = await prisma.marketingUnsubscribeToken.findUniqueOrThrow({ where: { email: key } });
  return `${siteUrl()}/unsubscribe/${row.token}`;
}

export async function optOutByToken(token: string): Promise<{ ok: true; email: string } | { ok: false }> {
  const clean = token.trim();
  if (!clean || clean.length > 80) return { ok: false };

  const link = await prisma.marketingUnsubscribeToken.findUnique({ where: { token: clean } });
  if (!link) {
    const already = await prisma.marketingOptOut.findUnique({ where: { token: clean } });
    if (already) return { ok: true, email: already.email };
    return { ok: false };
  }

  await prisma.marketingOptOut.upsert({
    where: { email: link.email },
    create: { email: link.email, token: link.token },
    update: { token: link.token },
  });
  return { ok: true, email: link.email };
}

export async function lookupUnsubscribeToken(token: string) {
  const clean = token.trim();
  if (!clean) return null;
  const link = await prisma.marketingUnsubscribeToken.findUnique({ where: { token: clean } });
  if (link) return { email: link.email, optedOut: await isMarketingOptedOut(link.email) };
  const opted = await prisma.marketingOptOut.findUnique({ where: { token: clean } });
  if (opted) return { email: opted.email, optedOut: true };
  return null;
}

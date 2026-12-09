import { prisma } from "@/lib/db";

const TTL_MS = 24 * 60 * 60 * 1000;

export function readIdempotencyKey(request: Request, body?: Record<string, unknown>): string {
  const header = request.headers.get("idempotency-key")?.trim() || "";
  if (header) return header.slice(0, 120);
  const fromBody = body && typeof body.idempotencyKey === "string" ? body.idempotencyKey.trim() : "";
  return fromBody.slice(0, 120);
}

export async function getIdempotentResponse(key: string): Promise<{
  status: number;
  body: unknown;
} | null> {
  if (!key) return null;
  const row = await prisma.idempotencyKey.findUnique({ where: { key } });
  if (!row) return null;
  if (row.expiresAt.getTime() < Date.now()) {
    await prisma.idempotencyKey.delete({ where: { key } }).catch(() => undefined);
    return null;
  }
  try {
    return { status: row.statusCode, body: JSON.parse(row.responseJson) as unknown };
  } catch {
    return null;
  }
}

export async function saveIdempotentResponse(
  key: string,
  statusCode: number,
  body: unknown,
): Promise<void> {
  if (!key) return;
  const responseJson = JSON.stringify(body).slice(0, 50_000);
  await prisma.idempotencyKey.upsert({
    where: { key },
    create: {
      key,
      statusCode,
      responseJson,
      expiresAt: new Date(Date.now() + TTL_MS),
    },
    update: {
      statusCode,
      responseJson,
      expiresAt: new Date(Date.now() + TTL_MS),
    },
  });
}

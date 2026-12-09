import { prisma } from "@/lib/db";

type Bucket = { hits: number[] };

/** In-process fallback when DB is unavailable (e.g. cold start). */
const memory = new Map<string, Bucket>();

function pruneMemory(now: number) {
  if (memory.size < 4000) return;
  for (const [key, bucket] of memory) {
    if (bucket.hits.length === 0 || now - bucket.hits[bucket.hits.length - 1]! > 60 * 60 * 1000) {
      memory.delete(key);
    }
  }
}

function memoryLimit(
  key: string,
  limit: number,
  windowMs: number,
): { ok: true } | { ok: false; retryAfterSec: number } {
  const now = Date.now();
  pruneMemory(now);
  const bucket = memory.get(key) ?? { hits: [] };
  bucket.hits = bucket.hits.filter((hit) => now - hit < windowMs);
  if (bucket.hits.length >= limit) {
    memory.set(key, bucket);
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - bucket.hits[0]!)) / 1000));
    return { ok: false, retryAfterSec };
  }
  bucket.hits.push(now);
  memory.set(key, bucket);
  return { ok: true };
}

export type RateLimitResult =
  | { ok: true; count: number }
  | { ok: false; retryAfterSec: number; count: number };

async function readHits(key: string, now: number, windowMs: number): Promise<number[]> {
  const row = await prisma.rateLimitBucket.findUnique({ where: { key } });
  let hits: number[] = [];
  if (row?.hitsJson) {
    try {
      const parsed = JSON.parse(row.hitsJson) as unknown;
      if (Array.isArray(parsed)) {
        hits = parsed.filter((n): n is number => typeof n === "number");
      }
    } catch {
      hits = [];
    }
  }
  return hits.filter((hit) => now - hit < windowMs);
}

/** Sliding window, persisted in SQLite so limits survive restarts. */
export async function rateLimitAsync(
  key: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  const now = Date.now();
  try {
    let hits = await readHits(key, now, windowMs);
    if (hits.length >= limit) {
      await prisma.rateLimitBucket.upsert({
        where: { key },
        create: { key, hitsJson: JSON.stringify(hits) },
        update: { hitsJson: JSON.stringify(hits) },
      });
      const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - hits[0]!)) / 1000));
      return { ok: false, retryAfterSec, count: hits.length };
    }
    hits.push(now);
    await prisma.rateLimitBucket.upsert({
      where: { key },
      create: { key, hitsJson: JSON.stringify(hits) },
      update: { hitsJson: JSON.stringify(hits) },
    });
    return { ok: true, count: hits.length };
  } catch {
    const result = memoryLimit(key, limit, windowMs);
    if (result.ok) {
      const bucket = memory.get(key);
      return { ok: true, count: bucket?.hits.length ?? 1 };
    }
    return { ...result, count: limit };
  }
}

/** Check whether a key is already at/over the limit without recording a hit. */
export async function isRateLimited(
  key: string,
  limit: number,
  windowMs: number,
): Promise<{ locked: boolean; count: number; retryAfterSec: number }> {
  const now = Date.now();
  try {
    const hits = await readHits(key, now, windowMs);
    if (hits.length >= limit) {
      return {
        locked: true,
        count: hits.length,
        retryAfterSec: Math.max(1, Math.ceil((windowMs - (now - hits[0]!)) / 1000)),
      };
    }
    return { locked: false, count: hits.length, retryAfterSec: 0 };
  } catch {
    const bucket = memory.get(key);
    const hits = (bucket?.hits ?? []).filter((hit) => now - hit < windowMs);
    if (hits.length >= limit) {
      return {
        locked: true,
        count: hits.length,
        retryAfterSec: Math.max(1, Math.ceil((windowMs - (now - hits[0]!)) / 1000)),
      };
    }
    return { locked: false, count: hits.length, retryAfterSec: 0 };
  }
}

export async function clearRateLimit(key: string): Promise<void> {
  memory.delete(key);
  try {
    await prisma.rateLimitBucket.delete({ where: { key } });
  } catch {
    // missing row is fine
  }
}

/** Sync wrapper kept for call sites that cannot await — prefer rateLimitAsync. */
export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
): { ok: true } | { ok: false; retryAfterSec: number } {
  return memoryLimit(key, limit, windowMs);
}

/**
 * Client IP. Only trusts X-Forwarded-For / X-Real-IP when TRUST_PROXY=1
 * (set behind Railway / Cloudflare / nginx).
 */
export function clientIp(request: Request): string {
  const trust = process.env.TRUST_PROXY === "1" || process.env.TRUST_PROXY === "true";
  if (trust) {
    const forwarded = request.headers.get("x-forwarded-for");
    if (forwarded) {
      const first = forwarded.split(",")[0]?.trim();
      if (first) return first.slice(0, 80);
    }
    const real = request.headers.get("x-real-ip")?.trim();
    if (real) return real.slice(0, 80);
  }
  return "local";
}

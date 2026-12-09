/** Public site origin for links, emails, and CORS (no trailing slash). */
export function siteUrl(): string {
  const raw =
    process.env.SITE_URL?.trim() ||
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    "http://localhost:3000";
  return raw.replace(/\/$/, "");
}

/**
 * Browser / server base for Next route handlers under `/api`.
 * Prefer NEXT_PUBLIC_API_BASE_URL so client fetches stay on the app origin.
 */
export function apiBaseUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ||
    process.env.API_BASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.SITE_URL?.trim() ||
    "http://localhost:3000";
  return raw.replace(/\/$/, "");
}

/** Origins allowed to call mutating APIs (SITE_URL plus optional extras). */
export function allowedOrigins(): string[] {
  const set = new Set<string>();
  for (const value of [
    process.env.SITE_URL,
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.NEXT_PUBLIC_API_BASE_URL,
    process.env.API_BASE_URL,
  ]) {
    const trimmed = value?.trim();
    if (!trimmed) continue;
    try {
      set.add(new URL(trimmed).origin);
    } catch {
      /* ignore invalid */
    }
  }
  const extras = process.env.ALLOWED_ORIGINS?.split(",") ?? [];
  for (const extra of extras) {
    const trimmed = extra.trim();
    if (!trimmed) continue;
    try {
      set.add(new URL(trimmed).origin);
    } catch {
      /* ignore invalid */
    }
  }
  if (set.size === 0) set.add("http://localhost:3000");
  return [...set];
}

export function isAllowedOrigin(origin: string | null | undefined): boolean {
  if (!origin || origin === "null") return false;
  try {
    return allowedOrigins().includes(new URL(origin).origin);
  } catch {
    return false;
  }
}

/** Resolve an `/api/...` path against the configured API base (client-safe). */
export function apiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const base = apiBaseUrl();
  const normalized = path.startsWith("/") ? path : `/${path}`;
  // Same-origin relative fetch when base matches the page (avoids CORS for local)
  if (typeof window !== "undefined") {
    try {
      if (new URL(base).origin === window.location.origin) return normalized;
    } catch {
      return normalized;
    }
  }
  return `${base}${normalized}`;
}

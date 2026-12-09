"use client";

import { apiUrl } from "@/lib/siteUrl";

/**
 * Shared browser API client.
 * - Paths resolve via NEXT_PUBLIC_API_BASE_URL / SITE_URL
 * - GET: in-flight dedupe + short TTL cache
 * - writes: same-key in-flight coalescing (double-submit / Strict Mode safe)
 * - 429: surfaces Retry-After so UI can back off
 */

export class ApiError extends Error {
  status: number;
  retryAfterSec?: number;
  body: unknown;

  constructor(message: string, status: number, body?: unknown, retryAfterSec?: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
    this.retryAfterSec = retryAfterSec;
  }
}

type Json = Record<string, unknown> | unknown[] | null;

const getInflight = new Map<string, Promise<unknown>>();
const getCache = new Map<string, { expires: number; value: unknown }>();
const writeInflight = new Map<string, Promise<unknown>>();

function cacheKey(method: string, path: string, bodyKey = ""): string {
  return `${method}:${path}:${bodyKey}`;
}

function parseRetryAfter(response: Response): number | undefined {
  const raw = response.headers.get("Retry-After");
  if (!raw) return undefined;
  const sec = Number(raw);
  return Number.isFinite(sec) && sec > 0 ? Math.ceil(sec) : undefined;
}

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return { raw: text };
  }
}

function errorMessage(body: unknown, fallback: string): string {
  if (body && typeof body === "object" && "error" in body) {
    const err = (body as { error?: unknown }).error;
    if (typeof err === "string" && err.trim()) return err;
  }
  return fallback;
}

async function rawFetch(
  path: string,
  init: RequestInit & { jsonBody?: boolean },
): Promise<{ response: Response; body: unknown }> {
  const { jsonBody, ...rest } = init;
  const headers = new Headers(rest.headers);
  headers.set("Accept", "application/json");
  if (jsonBody) headers.set("Content-Type", "application/json");

  const response = await fetch(apiUrl(path), {
    credentials: "include",
    ...rest,
    headers,
  });
  const body = await readBody(response);
  if (!response.ok) {
    throw new ApiError(
      errorMessage(
        body,
        response.status === 429 ? "Too many attempts. Try again shortly." : "Request failed",
      ),
      response.status,
      body,
      parseRetryAfter(response),
    );
  }
  return { response, body };
}

/** GET with in-flight dedupe and optional short cache (default 1.5s). */
export async function apiGet<T = unknown>(
  path: string,
  options?: { cacheMs?: number; signal?: AbortSignal },
): Promise<T> {
  const cacheMs = options?.cacheMs ?? 1500;
  const key = cacheKey("GET", path);
  const now = Date.now();
  const cached = getCache.get(key);
  if (cached && cached.expires > now) {
    return cached.value as T;
  }

  const existing = getInflight.get(key);
  if (existing) return existing as Promise<T>;

  const promise = rawFetch(path, { method: "GET", signal: options?.signal })
    .then(({ body }) => {
      getCache.set(key, { expires: Date.now() + cacheMs, value: body });
      return body as T;
    })
    .finally(() => {
      getInflight.delete(key);
    });

  getInflight.set(key, promise);
  return promise;
}

export type ApiSendOptions = {
  method?: "POST" | "PATCH" | "PUT" | "DELETE";
  body?: Json;
  headers?: HeadersInit;
  signal?: AbortSignal;
  /** Same key = only one in-flight write; later callers share that promise. */
  dedupeKey?: string;
  /** Skip JSON Content-Type (e.g. FormData uploads). */
  formData?: FormData;
};

/** Write helper with optional in-flight coalescing. */
export async function apiSend<T = unknown>(path: string, options: ApiSendOptions = {}): Promise<T> {
  const method = options.method || "POST";
  const bodyKey = options.formData
    ? "formdata"
    : options.body === undefined
      ? ""
      : JSON.stringify(options.body);
  const key = options.dedupeKey || cacheKey(method, path, bodyKey);

  const existing = writeInflight.get(key);
  if (existing) return existing as Promise<T>;

  const init: RequestInit & { jsonBody?: boolean } = {
    method,
    signal: options.signal,
    headers: options.headers,
  };
  if (options.formData) {
    init.body = options.formData;
  } else if (options.body !== undefined) {
    init.body = JSON.stringify(options.body);
    init.jsonBody = true;
  }

  const promise = rawFetch(path, init)
    .then(({ body }) => {
      // Mutations invalidate short GET caches for the same path family.
      for (const cachePath of getCache.keys()) {
        if (cachePath.includes(path.split("?")[0] || path)) getCache.delete(cachePath);
      }
      return body as T;
    })
    .finally(() => {
      writeInflight.delete(key);
    });

  writeInflight.set(key, promise);
  return promise;
}

/** Drop cached GETs (call after logout / major state changes). */
export function apiInvalidate(pathPrefix = ""): void {
  if (!pathPrefix) {
    getCache.clear();
    return;
  }
  for (const key of getCache.keys()) {
    if (key.includes(pathPrefix)) getCache.delete(key);
  }
}

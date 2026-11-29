import "server-only";
import { headers } from "next/headers";

/**
 * Small in-memory rate limiter (fixed window). Enough for one server;
 * move to the database or Redis if the site ever runs on several servers.
 */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  if (buckets.size > 10_000) {
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
  }
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true as const };
  }
  bucket.count++;
  if (bucket.count > limit) {
    return { ok: false as const, retryAfterMinutes: Math.max(1, Math.ceil((bucket.resetAt - now) / 60_000)) };
  }
  return { ok: true as const };
}

/** Best-effort client address, as reported by the reverse proxy. */
export async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

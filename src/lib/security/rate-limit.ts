import crypto from "node:crypto";
import { getSupabaseAdmin } from "@/lib/database/supabase";

const FALLBACK_DEV_SALT = crypto.randomBytes(16).toString("hex");

export function extractClientIp(headers: Headers): string {
  // Vercel sets this trusted header at the edge. On other hosts configure trusted proxy headers.
  const forwarded = process.env.VERCEL === "1"
    ? headers.get("x-vercel-forwarded-for")
    : headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  if (process.env.VERCEL === "1") return "unknown-client";
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "127.0.0.1";
}

export function hashRateLimitKey(namespace: string, ip: string): string {
  const secret = process.env.RATE_LIMIT_SECRET || FALLBACK_DEV_SALT;
  const hmac = crypto
    .createHmac("sha256", secret)
    .update(`${namespace}:${ip}`)
    .digest("hex");
  return `${namespace}:${hmac.slice(0, 32)}`;
}

export interface RateLimitCheckResult {
  allowed: boolean;
  remaining: number;
  unavailable: boolean;
}

/**
 * Checks and increments a persistent per-IP sliding/fixed window counter in Supabase.
 * Fail-closed when `failClosedWhenUnavailable` is true (required for AI intake).
 */
export async function checkPersistentRateLimit(options: {
  namespace: string;
  headers: Headers;
  windowSeconds: number;
  maxRequests: number;
  failClosedWhenUnavailable: boolean;
}): Promise<RateLimitCheckResult> {
  // A stable deployment-wide salt is required for consistent counters across instances.
  if (process.env.NODE_ENV === "production" && !process.env.RATE_LIMIT_SECRET) {
    return { allowed: false, remaining: 0, unavailable: true };
  }
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return {
      allowed: !options.failClosedWhenUnavailable,
      remaining: options.failClosedWhenUnavailable ? 0 : options.maxRequests,
      unavailable: true,
    };
  }

  const ip = extractClientIp(options.headers);
  const key = hashRateLimitKey(options.namespace, ip);

  const { data, error } = await supabase.rpc(
    "check_and_increment_rate_limit",
    {
      p_key: key,
      p_window_seconds: options.windowSeconds,
      p_max_requests: options.maxRequests,
    },
  );

  if (error || !Array.isArray(data) || data.length === 0) {
    return {
      allowed: !options.failClosedWhenUnavailable,
      remaining: 0,
      unavailable: true,
    };
  }

  const row = data[0] as { allowed: boolean; current_count: number };
  return {
    allowed: Boolean(row.allowed),
    remaining: Math.max(0, options.maxRequests - Number(row.current_count)),
    unavailable: false,
  };
}

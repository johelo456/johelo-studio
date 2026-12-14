import { env } from "cloudflare:workers";

function getKV(): KVNamespace | null {
  try {
    return (env as unknown as { SESSION?: KVNamespace })?.SESSION ?? null;
  } catch {
    return null;
  }
}

export function getClientIp(request: Request): string {
  const cfIp = request.headers.get("cf-connecting-ip");
  if (cfIp) return cfIp.trim().slice(0, 64);
  const xff = request.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim().slice(0, 64);
  return "local";
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

/**
 * Lightweight fixed-window KV rate limiter backed by `env.SESSION` KV.
 * Fails open safely if KV is unavailable in offline unit environments.
 */
export async function checkRateLimit(opts: {
  bucket: string;
  key: string;
  limit: number;
  windowSec: number;
}): Promise<RateLimitResult> {
  const kv = getKV();
  if (!kv) {
    return { allowed: true, remaining: opts.limit, retryAfterSec: 0 };
  }

  const windowIndex = Math.floor(Date.now() / 1000 / opts.windowSec);
  const kvKey = `rl:${opts.bucket}:${opts.key}:${windowIndex}`;

  try {
    const raw = await kv.get(kvKey);
    const count = raw ? Number(raw) || 0 : 0;
    if (count >= opts.limit) {
      const nextWindowStart = (windowIndex + 1) * opts.windowSec;
      const retryAfterSec = Math.max(1, nextWindowStart - Math.floor(Date.now() / 1000));
      return { allowed: false, remaining: 0, retryAfterSec };
    }
    return {
      allowed: true,
      remaining: Math.max(0, opts.limit - count),
      retryAfterSec: 0,
    };
  } catch {
    return { allowed: true, remaining: opts.limit, retryAfterSec: 0 };
  }
}

export async function recordRateLimitHit(opts: {
  bucket: string;
  key: string;
  windowSec: number;
}): Promise<void> {
  const kv = getKV();
  if (!kv) return;

  const windowIndex = Math.floor(Date.now() / 1000 / opts.windowSec);
  const kvKey = `rl:${opts.bucket}:${opts.key}:${windowIndex}`;

  try {
    const raw = await kv.get(kvKey);
    const count = (raw ? Number(raw) || 0 : 0) + 1;
    await kv.put(kvKey, String(count), {
      expirationTtl: Math.max(60, opts.windowSec + 30),
    });
  } catch {
    // non-fatal
  }
}

export async function clearRateLimit(opts: {
  bucket: string;
  key: string;
  windowSec: number;
}): Promise<void> {
  const kv = getKV();
  if (!kv) return;

  const windowIndex = Math.floor(Date.now() / 1000 / opts.windowSec);
  const kvKey = `rl:${opts.bucket}:${opts.key}:${windowIndex}`;
  try {
    await kv.delete(kvKey);
  } catch {
    // non-fatal
  }
}

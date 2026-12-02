import "server-only";

/**
 * Fixed-window, in-memory limiter. Good enough for one dev/server process;
 * Phase 2 replaces it with Upstash Redis so limits hold across instances.
 */
const windows = new Map<string, { count: number; resetAt: number }>();

export function takeToken(key: string, limit: number, windowMs: number): { ok: boolean; retryAfterSec: number } {
  const now = Date.now();
  const entry = windows.get(key);
  if (!entry || entry.resetAt <= now) {
    windows.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfterSec: 0 };
  }
  if (entry.count >= limit) return { ok: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
  entry.count++;
  return { ok: true, retryAfterSec: 0 };
}

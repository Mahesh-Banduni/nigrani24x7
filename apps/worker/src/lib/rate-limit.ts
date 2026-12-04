import type { MiddlewareHandler } from "hono";
import type { AppEnv } from "../env.js";

interface RateWindow {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, RateWindow>();

export function rateLimit(options: {
  keyPrefix: string;
  windowMs: number;
  max: number;
}): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const ip =
      c.req.header("cf-connecting-ip") ??
      c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ??
      "unknown";
    const key = `${options.keyPrefix}:${ip}`;
    const now = Date.now();

    const current = buckets.get(key);
    if (!current || current.resetAt <= now) {
      if (buckets.size > 5000) {
        for (const [k, v] of buckets.entries()) {
          if (v.resetAt <= now) buckets.delete(k);
        }
      }
      buckets.set(key, { count: 1, resetAt: now + options.windowMs });
      await next();
      return;
    }

    if (current.count >= options.max) {
      const retryAfterSec = Math.max(
        1,
        Math.ceil((current.resetAt - now) / 1000)
      );
      c.header("Retry-After", String(retryAfterSec));
      return c.json(
        { error: "Too many requests. Please try again later." },
        429
      );
    }

    current.count += 1;
    await next();
  };
}

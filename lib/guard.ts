// Small request guards for the public API routes.
//
// The limiter lives in memory, so each serverless instance counts on its own. That is
// "best effort": it stops floods and scripts hammering one route, but it is not a
// substitute for a Vercel Firewall rate-limit rule (which is shared across instances).

type Bucket = { n: number; reset: number };

const buckets = new Map<string, Bucket>();

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip") || "unknown";
}

/** Returns true while the caller is still within the limit for this route + key. */
export function allow(request: Request, route: string, limit: number, windowMs: number, extraKey = ""): boolean {
  const now = Date.now();
  if (buckets.size > 5000) {
    for (const [k, b] of buckets) if (now >= b.reset) buckets.delete(k);
  }
  const key = `${route}:${clientIp(request)}:${extraKey}`;
  const bucket = buckets.get(key);
  if (!bucket || now >= bucket.reset) {
    buckets.set(key, { n: 1, reset: now + windowMs });
    return true;
  }
  bucket.n += 1;
  return bucket.n <= limit;
}

/** Rejects a browser request that was sent from a different site. Requests with no Origin header pass. */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;

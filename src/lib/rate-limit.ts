// A small safety net against bots that hammer a form: each visitor address gets a few tries per window.
// It lives in the server's memory, so it is a speed bump, not a wall. The hidden "website" field catches the simplest bots.
const hits = new Map<string, number[]>();

/** Counts one try for this key. True when the key has gone over its limit inside the window. */
export function hit(key: string, limit: number, windowMs = 10 * 60_000) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
  return recent.length > limit;
}

/**
 * The visitor's address as the host sees it. Only the headers the hosting platform sets itself are used. The common
 * x-forwarded-for header is NOT used, because a visitor can type anything into it and so dodge the limit.
 */
export function clientIp(headers: Headers) {
  return headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip")?.trim() || "unknown";
}

/** One try per request for a public endpoint. True when this visitor has gone over the limit. */
export function tooMany(source: Request | Headers, key: string, limit = 6, windowMs = 10 * 60_000) {
  const headers = source instanceof Request ? source.headers : source;
  return hit(`${key}:${clientIp(headers)}`, limit, windowMs);
}

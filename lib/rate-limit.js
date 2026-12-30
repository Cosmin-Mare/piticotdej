/**
 * Simple in-memory sliding-window rate limiter (best-effort on serverless).
 * For stronger protection, add edge/WAF rate limits in production.
 */
export function rateLimit({ intervalMs, maxRequests }) {
  const hits = new Map();

  function prune(now) {
    for (const [key, times] of hits) {
      const fresh = times.filter((t) => now - t < intervalMs);
      if (fresh.length === 0) hits.delete(key);
      else hits.set(key, fresh);
    }
  }

  return {
    check(key) {
      const now = Date.now();
      prune(now);
      const times = hits.get(key) || [];
      if (times.length >= maxRequests) return false;
      times.push(now);
      hits.set(key, times);
      return true;
    },
  };
}

/**
 * The visitor's address. On Firebase App Hosting Google writes it in x-fah-client-ip and replaces whatever a visitor
 * sends there. The first entry of x-forwarded-for is not safe on App Hosting: visitors can make it up.
 */
export const clientIp = (req) =>
  (process.env.FIREBASE_CONFIG && req.headers.get("x-fah-client-ip"))
  || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
  || req.headers.get("x-real-ip")
  || "unknown";

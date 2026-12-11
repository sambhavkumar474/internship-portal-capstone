'use strict';
// Small, readable security middleware.

/**
 * Fixed-window rate limit per client IP.
 * options: { windowMs, max, now = Date.now }
 * Over the limit: 429 with a Retry-After header (seconds) and the error envelope, code RATE_LIMITED.
 */
function rateLimit({ windowMs, max, now = Date.now }) {
  const hits = new Map(); // ip -> { count, resetAt }
  let lastCleanup = now();

  return function limiter(req, res, next) {
    const time = now();
    const key = req.ip || 'unknown';

    // Purani entries hatao (har window mein ek baar), taaki Map bahut bada na ho
    if (time - lastCleanup > windowMs) {
      for (const [ip, entry] of hits) {
        if (entry.resetAt <= time) hits.delete(ip);
      }
      lastCleanup = time;
    }

    // Is IP ki window dhundo, ya nayi shuru karo
    let entry = hits.get(key);
    if (!entry || entry.resetAt <= time) {
      entry = { count: 0, resetAt: time + windowMs };
      hits.set(key, entry);
    }

    // Is request ko gino
    entry.count += 1;

    // Limit se zyada? Toh 429 bhejo
    if (entry.count > max) {
      const seconds = Math.max(1, Math.ceil((entry.resetAt - time) / 1000));
      res.set('Retry-After', String(seconds));
      return res.status(429).json({
        status: 'error',
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many requests. Please try again later.'
        }
      });
    }

    next();
  };
}

/** Security headers for every response. */
function securityHeaders() {
  return function headers(req, res, next) {
    res.set('Content-Security-Policy',
      "default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'");
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Referrer-Policy', 'no-referrer');
    res.set('X-Frame-Options', 'DENY');
    res.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  };
}

module.exports = { rateLimit, securityHeaders };
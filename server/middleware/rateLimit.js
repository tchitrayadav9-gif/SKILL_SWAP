// Simple in-memory rate limiter middleware (no extra package required).
// Protects sensitive endpoints like login and AI generation from brute-force/spam requests.
function createRateLimiter({ windowMs = 15 * 60 * 1000, max = 20, message = "Too many requests. Please try again later." } = {}) {
  const hits = new Map();

  return (req, res, next) => {
    const key = req.ip || req.socket?.remoteAddress || "unknown";
    const now = Date.now();
    const record = hits.get(key);

    if (!record || now > record.resetAt) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (record.count >= max) {
      return res.status(429).json({
        success: false,
        message
      });
    }

    record.count += 1;
    return next();
  };
}

module.exports = { createRateLimiter };

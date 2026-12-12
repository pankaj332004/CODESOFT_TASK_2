const AppError = require('../utils/AppError');

const activeStores = [];

const getClientIp = (req) => {
  const forwarded = req.headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || 'unknown';
};

/**
 * Creates a fixed-window IP rate limiter middleware that forwards 429 AppError on overflow.
 */
const createRateLimiter = ({
  windowMs = 15 * 60 * 1000,
  maxRequests = 100,
  keyPrefix = 'global',
  message = 'Too many requests, please try again later.',
  skip = null,
} = {}) => {
  const store = new Map();
  activeStores.push(store);

  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of store.entries()) {
      if (entry.resetAt <= now) {
        store.delete(key);
      }
    }
  }, Math.max(windowMs, 60 * 1000));

  if (typeof cleanupTimer.unref === 'function') {
    cleanupTimer.unref();
  }

  return (req, res, next) => {
    if (typeof skip === 'function' && skip(req)) {
      return next();
    }

    const now = Date.now();
    const limit = Math.max(1, Number(maxRequests) || 1);
    const key = `${keyPrefix}:${getClientIp(req)}`;
    let record = store.get(key);

    if (!record || record.resetAt <= now) {
      record = {
        count: 0,
        resetAt: now + windowMs,
      };
    }

    record.count += 1;
    store.set(key, record);

    const remaining = Math.max(0, limit - record.count);
    const resetEpochSeconds = Math.ceil(record.resetAt / 1000);

    res.setHeader('X-RateLimit-Limit', String(limit));
    res.setHeader('X-RateLimit-Remaining', String(remaining));
    res.setHeader('X-RateLimit-Reset', String(resetEpochSeconds));

    if (record.count > limit) {
      const retryAfterSeconds = Math.max(1, Math.ceil((record.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSeconds));
      return next(
        new AppError(message, 429, {
          retryAfterSeconds,
          limit,
          windowMs,
        })
      );
    }

    return next();
  };
};

const apiRateLimiter = createRateLimiter({
  windowMs: Number(process.env.API_RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  maxRequests: Number(process.env.API_RATE_LIMIT_MAX) || 200,
  keyPrefix: 'api',
  message: 'Too many API requests from this IP. Please slow down and try again shortly.',
  skip: (req) => req.path === '/health' || req.originalUrl === '/api/health',
});

const authRateLimiter = createRateLimiter({
  windowMs: Number(process.env.AUTH_RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  maxRequests: Number(process.env.AUTH_RATE_LIMIT_MAX) || 20,
  keyPrefix: 'auth',
  message: 'Too many authentication attempts. Please wait a few minutes before trying again.',
});

const aiRateLimiter = createRateLimiter({
  windowMs: Number(process.env.AI_RATE_LIMIT_WINDOW_MS) || 10 * 60 * 1000,
  maxRequests: Number(process.env.AI_RATE_LIMIT_MAX) || 15,
  keyPrefix: 'ai',
  message: 'AI quiz generation rate limit reached. Please wait before generating another quiz.',
});

const resetAllRateLimiters = () => {
  for (const store of activeStores) {
    store.clear();
  }
};

module.exports = {
  createRateLimiter,
  apiRateLimiter,
  authRateLimiter,
  aiRateLimiter,
  resetAllRateLimiters,
};

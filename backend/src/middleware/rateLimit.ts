import rateLimit from 'express-rate-limit';

export function createAuthRateLimiter(maxRequests = 15) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    max: maxRequests,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Too many authentication attempts. Please try again later.',
    },
  });
}

export function createApiRateLimiter(maxRequests = 300) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    max: maxRequests,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Too many requests. Please slow down.',
    },
  });
}

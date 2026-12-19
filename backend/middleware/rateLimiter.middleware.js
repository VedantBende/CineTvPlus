import rateLimit from 'express-rate-limit';

const getLimitOptions = (windowMs, max, message) => ({
  windowMs,
  max,
  message: { error: message },
  standardHeaders: true,
  legacyHeaders: false,
});

// Generous global cap to guard against volumetric flooding
export const globalLimiter = rateLimit(
  getLimitOptions(
    15 * 60 * 1000,
    1000,
    'Too many requests from this IP, please try again later.'
  )
);

// Tighter cap for auth/sync/delete endpoints
export const authLimiter = rateLimit(
  getLimitOptions(
    15 * 60 * 1000,
    60,
    'Too many authentication requests, please try again later.'
  )
);

// Moderate cap for admin management endpoints
export const adminLimiter = rateLimit(
  getLimitOptions(
    15 * 60 * 1000,
    120,
    'Too many admin requests, please try again later.'
  )
);

// TMDB & anime metadata proxy cap tuned for scrolling carousels
export const tmdbLimiter = rateLimit(
  getLimitOptions(
    5 * 60 * 1000,
    300,
    'Too many metadata requests from this IP, please try again later.'
  )
);

// Database write endpoints limiter
export const dbWriteLimiter = rateLimit(
  getLimitOptions(
    5 * 60 * 1000,
    120,
    'Too many database operations from this IP, please try again later.'
  )
);

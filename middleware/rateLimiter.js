/**
 * middleware/rateLimiter.js - Protects login and API endpoints from brute-force attacks.
 * Talks to: express-rate-limit, used by auth/auth.routes.js.
 */

const rateLimit = require('express-rate-limit');

/**
 * Limits login attempts to 10 requests per 15 minutes per IP address.
 */
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Max 10 login attempts per window
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many login attempts. Please try again after 15 minutes.',
  },
});

module.exports = { loginLimiter };

/**
 * middleware/auth.middleware.js - Verifies JWT Bearer token and attaches req.user.
 * Talks to: core/env.js, auth/user.model.js, middleware/ApiError.js.
 */

const jwt = require('jsonwebtoken');
const env = require('../core/env');
const User = require('../auth/user.model');
const ApiError = require('./ApiError');
const asyncHandler = require('./asyncHandler');

/**
 * Protects routes by requiring a valid "Authorization: Bearer <token>" header.
 * Loads the user from MongoDB and rejects inactive accounts.
 */
const authenticate = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'Access denied. No Bearer token provided.');
  }

  const token = authHeader.split(' ')[1];
  const decoded = jwt.verify(token, env.jwtSecret);

  const user = await User.findById(decoded.id);
  if (!user) {
    throw new ApiError(401, 'User belonging to this token no longer exists.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Contact an administrator.');
  }

  req.user = user;
  next();
});

module.exports = { authenticate };

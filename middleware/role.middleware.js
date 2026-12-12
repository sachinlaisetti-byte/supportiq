/**
 * middleware/role.middleware.js - Role-Based Access Control (RBAC) middleware.
 * Talks to: req.user (set by auth.middleware.js) and middleware/ApiError.js.
 */

const ApiError = require('./ApiError');

/**
 * Returns a middleware that allows only users with one of the specified roles.
 * @param  {...string} roles - Allowed roles (e.g. 'admin', 'agent', 'customer')
 * @returns {Function} Express middleware
 */
function authorizeRoles(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required'));
    }
    if (!roles.includes(req.user.role)) {
      return next(
        new ApiError(403, `Access denied. Role '${req.user.role}' is not authorized for this action.`)
      );
    }
    return next();
  };
}

module.exports = { authorizeRoles };

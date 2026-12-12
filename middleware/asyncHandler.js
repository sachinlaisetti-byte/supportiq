/**
 * middleware/asyncHandler.js - Wraps async route handlers to catch rejected promises.
 * Talks to: Express next() error middleware so we never need try/catch in every controller.
 */

/**
 * Takes an async controller function and forwards any thrown error to Express error handler.
 * @param {Function} fn - Async Express route handler (req, res, next)
 * @returns {Function} Wrapped Express middleware function
 */
function asyncHandler(fn) {
  return function (req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;

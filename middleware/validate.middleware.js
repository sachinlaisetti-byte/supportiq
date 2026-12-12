/**
 * middleware/validate.middleware.js - Checks express-validator results and returns 422 on failure.
 * Talks to: express-validator, middleware/ApiError.js, and route files.
 */

const { validationResult } = require('express-validator');
const ApiError = require('./ApiError');

/**
 * Middleware that inspects validation errors from express-validator.
 * If errors exist, passes a 422 ApiError to the central error handler.
 */
function validate(req, res, next) {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const formattedErrors = result.array().map((err) => ({
      field: err.path || err.param,
      message: err.msg,
    }));
    return next(new ApiError(422, 'Validation failed', formattedErrors));
  }
  return next();
}

module.exports = validate;

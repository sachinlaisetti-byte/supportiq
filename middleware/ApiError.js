/**
 * middleware/ApiError.js - Custom Error class for consistent HTTP API errors.
 * Talks to: middleware/error.middleware.js and all controllers.
 */

class ApiError extends Error {
  /**
   * Creates a structured API error with an HTTP status code.
   * @param {number} statusCode - HTTP status code (e.g., 400, 401, 403, 404, 409, 422)
   * @param {string} message - Human-readable error message
   * @param {Array} [errors] - Optional list of field validation errors
   */
  constructor(statusCode, message, errors = []) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = ApiError;

/**
 * middleware/error.middleware.js - Central 404 and error handling middleware.
 * Talks to: core/app.js (mounted at the end) and core/logger.js.
 */

const ApiError = require('./ApiError');
const logger = require('../core/logger');

/**
 * Handles requests to undefined routes and passes a 404 ApiError.
 */
function notFoundHandler(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

/**
 * Central Express error handler. Converts known Mongoose, JWT, and Multer errors
 * into clean JSON responses with { success: false, message, errors? }.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let errors = err.errors && err.errors.length > 0 ? err.errors : undefined;

  // Mongoose schema validation error
  if (err.name === 'ValidationError') {
    statusCode = 422;
    message = 'Database validation failed';
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  }

  // MongoDB duplicate key error (e.g., duplicate email)
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = `Duplicate value for ${field}. This ${field} already exists.`;
  }

  // Mongoose invalid ObjectId error
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token';
  }
  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Authentication token has expired';
  }

  // Multer file upload errors
  if (err.name === 'MulterError') {
    statusCode = 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? 'File too large. Maximum size is 2MB.' : err.message;
  }

  // Log server errors (500+)
  if (statusCode >= 500) {
    logger.error(`${req.method} ${req.originalUrl} -> ${statusCode}: ${err.stack || message}`);
  }

  const response = {
    success: false,
    message,
  };
  if (errors) {
    response.errors = errors;
  }

  res.status(statusCode).json(response);
}

module.exports = { notFoundHandler, errorHandler };

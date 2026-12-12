/**
 * auth/index.js - Entry point for the auth module.
 * Exports the Express router for mounting in core/app.js.
 */

const authRoutes = require('./auth.routes');

module.exports = authRoutes;

/**
 * tickets/index.js - Entry point for the tickets module.
 * Exports the ticket router (including replies and uploads) for mounting in core/app.js.
 */

const ticketRoutes = require('./ticket.routes');

module.exports = ticketRoutes;

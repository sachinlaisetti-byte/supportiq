/**
 * customers/report.routes.js - Admin-only reporting routes.
 * Talks to: customers/report.controller.js, middleware/auth.middleware.js, middleware/role.middleware.js.
 */

const express = require('express');
const reportController = require('./report.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');

const router = express.Router();

router.use(authenticate);
router.use(authorizeRoles('admin'));

router.get('/tickets.csv', reportController.exportTicketsCsv);
router.get('/summary', reportController.getSummary);
router.get('/logs', reportController.streamLogs);

module.exports = router;

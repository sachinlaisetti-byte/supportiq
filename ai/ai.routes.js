/**
 * ai/ai.routes.js - Express routes for the local AI engine.
 * Talks to: ai/ai.controller.js, middleware/ (auth, role, validate).
 */

const express = require('express');
const { body } = require('express-validator');
const aiController = require('./ai.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');
const validate = require('../middleware/validate.middleware');

const router = express.Router();

router.use(authenticate);
router.use(authorizeRoles('admin', 'agent'));

router.post(
  '/analyze',
  [
    body('subject').trim().notEmpty().withMessage('Subject is required'),
    body('message').trim().notEmpty().withMessage('Message is required'),
    validate,
  ],
  aiController.analyzeOnly
);

router.get('/similar/:ticketId', aiController.getSimilarTickets);
router.get('/model-info', aiController.getModelInfo);
router.post('/retrain', authorizeRoles('admin'), aiController.retrain);

module.exports = router;

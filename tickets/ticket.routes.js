/**
 * tickets/ticket.routes.js - Express routes for tickets, replies, and file attachments.
 * Talks to: ticket.controller.js, reply.controller.js, upload.controller.js, upload.middleware.js.
 */

const express = require('express');
const { body } = require('express-validator');
const ticketController = require('./ticket.controller');
const replyController = require('./reply.controller');
const uploadController = require('./upload.controller');
const upload = require('./upload.middleware');
const { authenticate } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');
const validate = require('../middleware/validate.middleware');

const router = express.Router();

// All ticket routes require authentication
router.use(authenticate);

// Ticket CRUD
router.post(
  '/',
  [
    body('subject').trim().notEmpty().withMessage('Subject is required'),
    body('message').trim().notEmpty().withMessage('Message is required'),
    validate,
  ],
  ticketController.createTicket
);

router.get('/', authorizeRoles('admin', 'agent'), ticketController.getTickets);
router.get('/my', authorizeRoles('customer'), ticketController.getMyTickets);
router.get('/:id', ticketController.getTicketById);

router.put('/:id', authorizeRoles('admin', 'agent'), ticketController.updateTicket);

router.patch(
  '/:id/status',
  authorizeRoles('admin', 'agent'),
  [
    body('status')
      .isIn(['open', 'in_progress', 'resolved', 'closed'])
      .withMessage('Invalid status value'),
    validate,
  ],
  ticketController.updateTicketStatus
);

router.patch(
  '/:id/assign',
  authorizeRoles('admin'),
  [
    body('agentId')
      .optional()
      .isMongoId()
      .withMessage('Valid agentId is required'),
    validate,
  ],
  ticketController.assignTicket
);

router.post('/:id/reanalyze', authorizeRoles('admin', 'agent'), ticketController.reanalyzeTicket);
router.delete('/:id', authorizeRoles('admin'), ticketController.deleteTicket);

// Replies routes
router.post(
  '/:id/replies',
  [body('message').trim().notEmpty().withMessage('Reply message is required'), validate],
  replyController.addReply
);
router.get('/:id/replies', replyController.getReplies);

// File attachment upload route
router.post('/:id/attachment', upload.single('file'), uploadController.uploadAttachment);

module.exports = router;

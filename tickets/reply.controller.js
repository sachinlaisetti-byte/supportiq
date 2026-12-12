/**
 * tickets/reply.controller.js - Handles adding and listing replies on support tickets.
 * Talks to: tickets/reply.model.js, tickets/ticket.model.js, middleware/asyncHandler.js.
 */

const Reply = require('./reply.model');
const Ticket = require('./ticket.model');
const asyncHandler = require('../middleware/asyncHandler');
const ApiError = require('../middleware/ApiError');
const logger = require('../core/logger');

/**
 * Helper to verify that a customer owns the ticket before reading or replying.
 */
function ensureTicketAccess(user, ticket) {
  if (user.role === 'admin' || user.role === 'agent') return;
  if (
    user.linkedCustomer &&
    ticket.customer.toString() === user.linkedCustomer.toString()
  ) {
    return;
  }
  throw new ApiError(403, 'Access denied. You can only access replies on your own tickets.');
}

/**
 * Adds a reply to a ticket.
 * POST /api/v1/tickets/:id/replies
 */
const addReply = asyncHandler(async (req, res) => {
  const ticket = await Ticket.findById(req.params.id);
  if (!ticket) {
    throw new ApiError(404, 'Ticket not found');
  }

  ensureTicketAccess(req.user, ticket);

  const reply = await Reply.create({
    ticket: ticket._id,
    author: req.user._id,
    message: req.body.message,
    isAiDraft: Boolean(req.body.isAiDraft),
  });

  logger.info(`Reply added to ticket ${ticket._id} by ${req.user.email}`);

  res.status(201).json({
    success: true,
    message: 'Reply added successfully',
    data: reply,
  });
});

/**
 * Lists all replies for a ticket.
 * GET /api/v1/tickets/:id/replies
 */
const getReplies = asyncHandler(async (req, res) => {
  const ticket = await Ticket.findById(req.params.id);
  if (!ticket) {
    throw new ApiError(404, 'Ticket not found');
  }

  ensureTicketAccess(req.user, ticket);

  const replies = await Reply.find({ ticket: ticket._id })
    .populate('author', 'name email role')
    .sort('createdAt');

  res.status(200).json({
    success: true,
    message: 'Replies fetched successfully',
    data: replies,
  });
});

module.exports = { addReply, getReplies };

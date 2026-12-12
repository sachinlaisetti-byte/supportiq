/**
 * tickets/ticket.controller.js - Ticket CRUD, status transitions, assignment, and AI integration.
 * Talks to: tickets/ticket.model.js, customers/customer.model.js, auth/user.model.js, ai/aiEngine.js.
 */

const Ticket = require('./ticket.model');
const Customer = require('../customers/customer.model');
const User = require('../auth/user.model');
const aiEngine = require('../ai/aiEngine');
const asyncHandler = require('../middleware/asyncHandler');
const ApiError = require('../middleware/ApiError');
const logger = require('../core/logger');

// Allowed status transitions: open -> in_progress -> resolved -> closed; reopen: resolved -> in_progress
const ALLOWED_TRANSITIONS = {
  open: ['in_progress'],
  in_progress: ['resolved'],
  resolved: ['closed', 'in_progress'],
  closed: [],
};

/**
 * Creates a new ticket and runs the local ML engine for category, priority,
 * sentiment, summary, suggestedReply, confidence, and similarTickets.
 * POST /api/v1/tickets
 */
const createTicket = asyncHandler(async (req, res) => {
  const { subject, message } = req.body;
  let customerDoc = null;

  if (req.user.role === 'customer') {
    // Auto-link customer role to their own Customer record (or create one if missing)
    if (req.user.linkedCustomer) {
      customerDoc = await Customer.findById(req.user.linkedCustomer);
    }
    if (!customerDoc) {
      customerDoc = await Customer.findOne({ email: req.user.email });
      if (!customerDoc) {
        customerDoc = await Customer.create({
          name: req.user.name,
          email: req.user.email,
          createdBy: req.user._id,
        });
      }
      await User.findByIdAndUpdate(req.user._id, { linkedCustomer: customerDoc._id });
      req.user.linkedCustomer = customerDoc._id;
    }
  } else {
    // Admin or agent must provide a valid customer ID
    if (!req.body.customer) {
      throw new ApiError(422, 'Validation failed', [
        { field: 'customer', message: 'Customer ID is required' },
      ]);
    }
    customerDoc = await Customer.findById(req.body.customer);
    if (!customerDoc) {
      throw new ApiError(404, 'Customer not found');
    }
  }

  // Run local offline ML analysis
  const aiResult = aiEngine.analyzeTicket(subject, message, customerDoc.name);

  // Find similar past tickets using TF-IDF cosine similarity
  const pastTickets = await Ticket.find()
    .select('subject message category status')
    .limit(200);
  const similar = aiEngine.findSimilarTickets(`${subject} ${message}`, pastTickets);

  const ticket = await Ticket.create({
    customer: customerDoc._id,
    subject,
    message,
    category: aiResult.category,
    priority: aiResult.priority,
    sentiment: aiResult.sentiment,
    aiSummary: aiResult.summary,
    aiSuggestedReply: aiResult.suggestedReply,
    aiConfidence: aiResult.confidence,
    aiSource: aiResult.source,
    similarTickets: similar.map((s) => s._id),
    createdBy: req.user._id,
  });

  logger.info(
    `Ticket created: ${ticket._id} [${ticket.category}/${ticket.priority}] by ${req.user.email}`
  );

  res.status(201).json({
    success: true,
    message: 'Ticket created and analyzed successfully',
    data: ticket,
  });
});

/**
 * Lists all tickets with filters, search, sort, and pagination (admin, agent).
 * GET /api/v1/tickets?status=&priority=&category=&sentiment=&customer=&search=&sort=&page=&limit=
 */
const getTickets = asyncHandler(async (req, res) => {
  const {
    status,
    priority,
    category,
    sentiment,
    customer,
    search,
    sort = '-createdAt',
    page = 1,
    limit = 10,
  } = req.query;

  const filter = {};
  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (category) filter.category = category;
  if (sentiment) filter.sentiment = sentiment;
  if (customer) filter.customer = customer;
  if (search && search.trim() !== '') {
    filter.subject = new RegExp(search.trim(), 'i');
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const skip = (pageNum - 1) * limitNum;

  const [tickets, total] = await Promise.all([
    Ticket.find(filter)
      .populate('customer', 'name email company plan')
      .populate('assignedTo', 'name email')
      .sort(sort)
      .skip(skip)
      .limit(limitNum),
    Ticket.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    message: 'Tickets fetched successfully',
    data: tickets,
    meta: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    },
  });
});

/**
 * Lists tickets belonging to the logged-in customer.
 * GET /api/v1/tickets/my
 */
const getMyTickets = asyncHandler(async (req, res) => {
  if (!req.user.linkedCustomer) {
    return res.status(200).json({
      success: true,
      message: 'No tickets found for your account',
      data: [],
    });
  }

  const tickets = await Ticket.find({ customer: req.user.linkedCustomer }).sort('-createdAt');

  res.status(200).json({
    success: true,
    message: 'Your tickets fetched successfully',
    data: tickets,
  });
});

/**
 * Gets a single ticket by ID (with ownership check for customers).
 * GET /api/v1/tickets/:id
 */
const getTicketById = asyncHandler(async (req, res) => {
  const ticket = await Ticket.findById(req.params.id)
    .populate('customer', 'name email company plan')
    .populate('assignedTo', 'name email')
    .populate('similarTickets', 'subject category status');

  if (!ticket) {
    throw new ApiError(404, 'Ticket not found');
  }

  if (
    req.user.role === 'customer' &&
    (!req.user.linkedCustomer ||
      ticket.customer._id.toString() !== req.user.linkedCustomer.toString())
  ) {
    throw new ApiError(403, 'Access denied. You can only view your own tickets.');
  }

  res.status(200).json({
    success: true,
    message: 'Ticket fetched successfully',
    data: ticket,
  });
});

/**
 * Updates ticket fields (admin, agent).
 * PUT /api/v1/tickets/:id
 */
const updateTicket = asyncHandler(async (req, res) => {
  const allowedFields = ['subject', 'message', 'priority', 'category'];
  const updates = {};
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  }

  const ticket = await Ticket.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });

  if (!ticket) {
    throw new ApiError(404, 'Ticket not found');
  }

  res.status(200).json({
    success: true,
    message: 'Ticket updated successfully',
    data: ticket,
  });
});

/**
 * Updates ticket status following valid state transitions.
 * PATCH /api/v1/tickets/:id/status
 */
const updateTicketStatus = asyncHandler(async (req, res) => {
  const { status: newStatus } = req.body;
  const ticket = await Ticket.findById(req.params.id);

  if (!ticket) {
    throw new ApiError(404, 'Ticket not found');
  }

  const allowedNext = ALLOWED_TRANSITIONS[ticket.status] || [];
  if (!allowedNext.includes(newStatus)) {
    throw new ApiError(
      400,
      `Invalid status transition from '${ticket.status}' to '${newStatus}'. Allowed: ${allowedNext.join(', ') || 'none'}`
    );
  }

  ticket.status = newStatus;
  await ticket.save();

  logger.info(`Ticket ${ticket._id} status changed to ${newStatus} by ${req.user.email}`);

  res.status(200).json({
    success: true,
    message: `Ticket status updated to ${newStatus}`,
    data: ticket,
  });
});

/**
 * Assigns a ticket to an agent (admin only).
 * PATCH /api/v1/tickets/:id/assign
 */
const assignTicket = asyncHandler(async (req, res) => {
  const agentId = req.body.agentId || req.body.assignedTo;
  const agent = await User.findById(agentId);

  if (!agent || (agent.role !== 'agent' && agent.role !== 'admin')) {
    throw new ApiError(404, 'Target agent user not found');
  }

  const ticket = await Ticket.findByIdAndUpdate(
    req.params.id,
    { assignedTo: agent._id },
    { new: true }
  ).populate('assignedTo', 'name email role');

  if (!ticket) {
    throw new ApiError(404, 'Ticket not found');
  }

  logger.info(`Ticket ${ticket._id} assigned to ${agent.email} by ${req.user.email}`);

  res.status(200).json({
    success: true,
    message: 'Ticket assigned successfully',
    data: ticket,
  });
});

/**
 * Re-runs the local ML engine on an existing ticket (admin, agent).
 * POST /api/v1/tickets/:id/reanalyze
 */
const reanalyzeTicket = asyncHandler(async (req, res) => {
  const ticket = await Ticket.findById(req.params.id).populate('customer', 'name');
  if (!ticket) {
    throw new ApiError(404, 'Ticket not found');
  }

  const customerName = ticket.customer ? ticket.customer.name : 'Customer';
  const aiResult = aiEngine.analyzeTicket(ticket.subject, ticket.message, customerName);

  ticket.category = aiResult.category;
  ticket.priority = aiResult.priority;
  ticket.sentiment = aiResult.sentiment;
  ticket.aiSummary = aiResult.summary;
  ticket.aiSuggestedReply = aiResult.suggestedReply;
  ticket.aiConfidence = aiResult.confidence;
  ticket.aiSource = aiResult.source;
  await ticket.save();

  res.status(200).json({
    success: true,
    message: 'Ticket re-analyzed successfully',
    data: ticket,
  });
});

/**
 * Deletes a ticket (admin only).
 * DELETE /api/v1/tickets/:id
 */
const deleteTicket = asyncHandler(async (req, res) => {
  const ticket = await Ticket.findByIdAndDelete(req.params.id);
  if (!ticket) {
    throw new ApiError(404, 'Ticket not found');
  }

  logger.info(`Ticket ${ticket._id} deleted by ${req.user.email}`);

  res.status(200).json({
    success: true,
    message: 'Ticket deleted successfully',
    data: null,
  });
});

module.exports = {
  createTicket,
  getTickets,
  getMyTickets,
  getTicketById,
  updateTicket,
  updateTicketStatus,
  assignTicket,
  reanalyzeTicket,
  deleteTicket,
};

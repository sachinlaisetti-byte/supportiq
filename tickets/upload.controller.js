/**
 * tickets/upload.controller.js - Handles saving uploaded attachment path to a ticket.
 * Talks to: tickets/ticket.model.js, middleware/asyncHandler.js, middleware/ApiError.js.
 */

const Ticket = require('./ticket.model');
const asyncHandler = require('../middleware/asyncHandler');
const ApiError = require('../middleware/ApiError');
const logger = require('../core/logger');

/**
 * Attaches an uploaded file to a ticket.
 * POST /api/v1/tickets/:id/attachment
 */
const uploadAttachment = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please upload a file (jpg, png, pdf, or txt, max 2MB)');
  }

  const ticket = await Ticket.findById(req.params.id);
  if (!ticket) {
    throw new ApiError(404, 'Ticket not found');
  }

  // Customers can only upload to their own ticket
  if (
    req.user.role === 'customer' &&
    (!req.user.linkedCustomer || ticket.customer.toString() !== req.user.linkedCustomer.toString())
  ) {
    throw new ApiError(403, 'Access denied. You can only attach files to your own tickets.');
  }

  ticket.attachment = `uploads/${req.file.filename}`;
  await ticket.save();

  logger.info(`Attachment uploaded for ticket ${ticket._id} by ${req.user.email}`);

  res.status(200).json({
    success: true,
    message: 'Attachment uploaded successfully',
    data: {
      ticketId: ticket._id,
      attachment: ticket.attachment,
    },
  });
});

module.exports = { uploadAttachment };

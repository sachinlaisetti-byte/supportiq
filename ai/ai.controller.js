/**
 * ai/ai.controller.js - Express handlers for AI analysis, similarity search, model info, and retraining.
 * Talks to: ai/aiEngine.js, ai/train.js, tickets/ticket.model.js, middleware/asyncHandler.js.
 */

const aiEngine = require('./aiEngine');
const { trainModel } = require('./train');
const Ticket = require('../tickets/ticket.model');
const asyncHandler = require('../middleware/asyncHandler');
const ApiError = require('../middleware/ApiError');
const logger = require('../core/logger');

/**
 * Analyzes a ticket subject and message WITHOUT saving to the database.
 * POST /api/v1/ai/analyze
 */
const analyzeOnly = asyncHandler(async (req, res) => {
  const { subject, message, customerName } = req.body;
  const result = aiEngine.analyzeTicket(subject, message, customerName || 'Customer');

  res.status(200).json({
    success: true,
    message: 'Ticket analyzed successfully using local ML engine',
    data: result,
  });
});

/**
 * Finds the top 3 similar past tickets for a given ticket ID.
 * GET /api/v1/ai/similar/:ticketId
 */
const getSimilarTickets = asyncHandler(async (req, res) => {
  const target = await Ticket.findById(req.params.ticketId);
  if (!target) {
    throw new ApiError(404, 'Ticket not found');
  }

  const otherTickets = await Ticket.find({ _id: { $ne: target._id } })
    .select('subject message category status')
    .limit(200);

  const similar = aiEngine.findSimilarTickets(
    `${target.subject} ${target.message}`,
    otherTickets
  );

  res.status(200).json({
    success: true,
    message: 'Similar tickets fetched successfully',
    data: similar,
  });
});

/**
 * Returns metadata about the trained local ML model.
 * GET /api/v1/ai/model-info
 */
const getModelInfo = asyncHandler(async (req, res) => {
  const info = aiEngine.getModelInfo();

  res.status(200).json({
    success: true,
    message: 'Model info fetched successfully',
    data: info,
  });
});

/**
 * Retrains the local Naive Bayes model on trainingData.json (admin only).
 * POST /api/v1/ai/retrain
 */
const retrain = asyncHandler(async (req, res) => {
  const report = trainModel(true);
  aiEngine.reloadModel();
  logger.info(`Admin ${req.user.email} retrained ML model. Accuracy: ${report.accuracy}%`);

  res.status(200).json({
    success: true,
    message: 'Local ML model retrained successfully',
    data: report,
  });
});

module.exports = {
  analyzeOnly,
  getSimilarTickets,
  getModelInfo,
  retrain,
};

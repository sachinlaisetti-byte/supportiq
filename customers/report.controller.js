/**
 * customers/report.controller.js - Admin reporting endpoints using Node.js streams and MongoDB aggregations.
 * Talks to: tickets/ticket.model.js, logs/app.log, middleware/asyncHandler.js.
 */

const fs = require('fs');
const path = require('path');
const { Transform } = require('stream');
const Ticket = require('../tickets/ticket.model');
const asyncHandler = require('../middleware/asyncHandler');

/**
 * Escapes a value for safe CSV output.
 */
function csvEscape(val) {
  const str = String(val === null || val === undefined ? '' : val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Streams all tickets as a CSV file using a MongoDB cursor and a Node.js Transform stream.
 * GET /api/v1/reports/tickets.csv
 */
const exportTicketsCsv = asyncHandler(async (req, res) => {
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="tickets-report.csv"');

  // Write CSV header row
  res.write('ID,Subject,Category,Priority,Sentiment,Status,Confidence,AI Source,CreatedAt\n');

  const cursor = Ticket.find().sort('-createdAt').cursor();

  const csvTransform = new Transform({
    objectMode: true,
    transform(ticket, encoding, callback) {
      const row = [
        csvEscape(ticket._id),
        csvEscape(ticket.subject),
        csvEscape(ticket.category),
        csvEscape(ticket.priority),
        csvEscape(ticket.sentiment),
        csvEscape(ticket.status),
        csvEscape(ticket.aiConfidence),
        csvEscape(ticket.aiSource),
        csvEscape(ticket.createdAt ? ticket.createdAt.toISOString() : ''),
      ].join(',');
      callback(null, `${row}\n`);
    },
  });

  cursor.pipe(csvTransform).pipe(res);
});

/**
 * Returns aggregated ticket counts by status, priority, category, sentiment, and total.
 * GET /api/v1/reports/summary
 */
const getSummary = asyncHandler(async (req, res) => {
  const [total, byStatus, byPriority, byCategory, bySentiment] = await Promise.all([
    Ticket.countDocuments(),
    Ticket.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Ticket.aggregate([{ $group: { _id: '$priority', count: { $sum: 1 } } }]),
    Ticket.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
    Ticket.aggregate([{ $group: { _id: '$sentiment', count: { $sum: 1 } } }]),
  ]);

  const toMap = (arr) =>
    arr.reduce((acc, item) => {
      acc[item._id || 'unknown'] = item.count;
      return acc;
    }, {});

  res.status(200).json({
    success: true,
    message: 'Ticket summary generated successfully',
    data: {
      total,
      byStatus: toMap(byStatus),
      byPriority: toMap(byPriority),
      byCategory: toMap(byCategory),
      bySentiment: toMap(bySentiment),
    },
  });
});

/**
 * Streams the tail of logs/app.log to the response.
 * GET /api/v1/reports/logs
 */
const streamLogs = asyncHandler(async (req, res) => {
  const logPath = path.join(__dirname, '..', 'logs', 'app.log');
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');

  if (!fs.existsSync(logPath)) {
    return res.status(200).send('No logs recorded yet.\n');
  }

  const stat = fs.statSync(logPath);
  const maxBytes = 16 * 1024; // Stream last 16KB
  const start = Math.max(0, stat.size - maxBytes);

  const readStream = fs.createReadStream(logPath, { start, encoding: 'utf8' });
  readStream.pipe(res);
});

module.exports = {
  exportTicketsCsv,
  getSummary,
  streamLogs,
};

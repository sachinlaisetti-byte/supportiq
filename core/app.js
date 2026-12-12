/**
 * core/app.js - Configures Express application, global middleware, and API v1 routes.
 * Talks to: auth/, customers/, tickets/, ai/, and middleware/error.middleware.js.
 */

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');

const authRouter = require('../auth');
const customerRouter = require('../customers');
const reportRouter = require('../customers/report.routes');
const ticketRouter = require('../tickets');
const aiRouter = require('../ai');
const { notFoundHandler, errorHandler } = require('../middleware/error.middleware');

const app = express();

// Security & utility middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10kb' }));
app.use(morgan('dev'));

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'SupportIQ API is running',
    data: { status: 'ok', timestamp: new Date().toISOString() },
  });
});

// Mount all feature routers under /api/v1
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/customers', customerRouter);
app.use('/api/v1/tickets', ticketRouter);
app.use('/api/v1/ai', aiRouter);
app.use('/api/v1/reports', reportRouter);

// 404 and central error handler (must be last)
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;

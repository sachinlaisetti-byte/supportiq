/**
 * core/server.js - Application entry point: connects DB, ensures ML model is trained, and starts HTTP server.
 * Talks to: core/env.js, core/db.js, core/app.js, core/logger.js, ai/aiEngine.js.
 */

const env = require('./env');
const connectDB = require('./db');
const app = require('./app');
const logger = require('./logger');
const aiEngine = require('../ai/aiEngine');

async function startServer() {
  // 1. Connect to MongoDB Atlas
  await connectDB();

  // 2. Auto-train local ML model if ai/model.json is missing
  aiEngine.ensureModelLoaded();

  // 3. Start listening
  app.listen(env.port, () => {
    logger.info(`SupportIQ server running in ${env.nodeEnv} mode on port ${env.port}`);
  });
}

startServer();

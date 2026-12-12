/**
 * core/db.js - Connects to MongoDB Atlas using Mongoose.
 * Talks to: core/env.js (for mongoUri) and core/logger.js (for status logs).
 */

const dns = require('dns');
const mongoose = require('mongoose');
const env = require('./env');
const logger = require('./logger');

// Use Google/Cloudflare DNS for SRV lookups on Windows networks where local DNS refuses SRV
dns.setServers(['8.8.8.8', '1.1.1.1']);

/**
 * Connects to MongoDB Atlas with try/catch.
 * Exits the process if the connection fails so the app does not run broken.
 */
async function connectDB() {
  try {
    const conn = await mongoose.connect(env.mongoUri);
    logger.info(`MongoDB connected: ${conn.connection.host} (DB: ${conn.connection.name})`);
  } catch (err) {
    logger.error(`MongoDB connection failed: ${err.message}`);
    process.exit(1);
  }
}

module.exports = connectDB;

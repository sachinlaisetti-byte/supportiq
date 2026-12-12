/**
 * core/env.js - Loads and validates environment variables from .env.
 * Talks to: dotenv, process.env, and is imported by core/server.js, core/db.js, auth/, middleware/.
 */

const path = require('path');
const dotenv = require('dotenv');

// Load .env from the project root directory
dotenv.config({ path: path.join(__dirname, '..', '.env') });

// List of required environment variables for SupportIQ
const requiredVars = ['PORT', 'MONGO_URI', 'JWT_SECRET', 'JWT_EXPIRES_IN', 'NODE_ENV'];

// Fail fast if any required variable is missing or empty
for (const key of requiredVars) {
  if (!process.env[key] || process.env[key].trim() === '') {
    console.error(`[ENV ERROR] Missing required environment variable: ${key}`);
    process.exit(1);
  }
}

// Export validated configuration object
module.exports = {
  port: parseInt(process.env.PORT, 10) || 5000,
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN,
  nodeEnv: process.env.NODE_ENV,
};

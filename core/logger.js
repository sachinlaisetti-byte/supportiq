/**
 * core/logger.js - Simple file and console logger using Node.js fs.appendFile.
 * Talks to: logs/app.log, logs/error.log, and is used by all folders for logging.
 */

const fs = require('fs');
const path = require('path');

const logsDir = path.join(__dirname, '..', 'logs');
const appLogPath = path.join(logsDir, 'app.log');
const errorLogPath = path.join(logsDir, 'error.log');

// Ensure logs directory exists
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

/**
 * Formats a log line with an ISO timestamp and log level.
 * @param {string} level - INFO, WARN, or ERROR
 * @param {string} message - The log message
 * @returns {string} Formatted log line
 */
function formatLine(level, message) {
  const timestamp = new Date().toISOString();
  return `[${timestamp}] [${level}] ${message}\n`;
}

/**
 * Writes an informational message to console and logs/app.log.
 * @param {string} message - Message to log
 */
function info(message) {
  const line = formatLine('INFO', message);
  console.log(line.trim());
  fs.appendFile(appLogPath, line, (err) => {
    if (err) console.error('Failed to write to app.log:', err.message);
  });
}

/**
 * Writes a warning message to console and logs/app.log.
 * @param {string} message - Warning message to log
 */
function warn(message) {
  const line = formatLine('WARN', message);
  console.warn(line.trim());
  fs.appendFile(appLogPath, line, (err) => {
    if (err) console.error('Failed to write to app.log:', err.message);
  });
}

/**
 * Writes an error message to console, logs/app.log, and logs/error.log.
 * @param {string} message - Error message or stack trace
 */
function error(message) {
  const line = formatLine('ERROR', message);
  console.error(line.trim());
  fs.appendFile(appLogPath, line, (err) => {
    if (err) console.error('Failed to write to app.log:', err.message);
  });
  fs.appendFile(errorLogPath, line, (err) => {
    if (err) console.error('Failed to write to error.log:', err.message);
  });
}

module.exports = { info, warn, error };

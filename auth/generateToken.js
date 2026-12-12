/**
 * auth/generateToken.js - Generates signed JWT tokens for authenticated users.
 * Talks to: jsonwebtoken and core/env.js.
 */

const jwt = require('jsonwebtoken');
const env = require('../core/env');

/**
 * Creates a signed JWT containing the user's ID and role.
 * @param {Object} user - Mongoose User document
 * @returns {string} Signed JWT token
 */
function generateToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

module.exports = generateToken;

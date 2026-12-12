/**
 * auth/auth.controller.js - Handles user registration, login, profile, agent creation, and password change.
 * Talks to: auth/user.model.js, auth/generateToken.js, middleware/asyncHandler.js, middleware/ApiError.js.
 */

const User = require('./user.model');
const generateToken = require('./generateToken');
const asyncHandler = require('../middleware/asyncHandler');
const ApiError = require('../middleware/ApiError');
const logger = require('../core/logger');

/**
 * Registers a new customer account. Role is always forced to 'customer'.
 * POST /api/v1/auth/register
 */
const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  // Force role to customer so users cannot self-assign admin/agent roles
  const user = await User.create({
    name,
    email,
    password,
    role: 'customer',
  });

  const token = generateToken(user);
  logger.info(`New customer registered: ${user.email}`);

  res.status(201).json({
    success: true,
    message: 'Customer registered successfully',
    data: {
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    },
  });
});

/**
 * Authenticates a user with email and password and returns a JWT token.
 * POST /api/v1/auth/login
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Explicitly select password because User schema has select: false
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated. Please contact an administrator.');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const token = generateToken(user);
  logger.info(`User logged in: ${user.email} (${user.role})`);

  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: {
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        linkedCustomer: user.linkedCustomer,
      },
    },
  });
});

/**
 * Returns the currently authenticated user's profile.
 * GET /api/v1/auth/me
 */
const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    message: 'User profile fetched',
    data: req.user,
  });
});

/**
 * Allows an admin to create a new support agent account.
 * POST /api/v1/auth/create-agent
 */
const createAgent = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const agent = await User.create({
    name,
    email,
    password,
    role: 'agent',
  });

  logger.info(`Admin ${req.user.email} created agent: ${agent.email}`);

  res.status(201).json({
    success: true,
    message: 'Agent account created successfully',
    data: {
      id: agent._id,
      name: agent.name,
      email: agent.email,
      role: agent.role,
    },
  });
});

/**
 * Allows an authenticated user to change their own password.
 * PUT /api/v1/auth/change-password
 */
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');
  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(401, 'Current password is incorrect');
  }

  user.password = newPassword;
  await user.save();

  logger.info(`Password changed for user: ${user.email}`);

  res.status(200).json({
    success: true,
    message: 'Password updated successfully',
    data: null,
  });
});

module.exports = {
  register,
  login,
  getMe,
  createAgent,
  changePassword,
};

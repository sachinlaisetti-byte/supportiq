/**
 * customers/customer.controller.js - CRUD operations for Customers with search, filter, sort, and pagination.
 * Talks to: customers/customer.model.js, middleware/asyncHandler.js, middleware/ApiError.js.
 */

const Customer = require('./customer.model');
const asyncHandler = require('../middleware/asyncHandler');
const ApiError = require('../middleware/ApiError');
const logger = require('../core/logger');

/**
 * Create a new customer record.
 * POST /api/v1/customers
 */
const createCustomer = asyncHandler(async (req, res) => {
  const { name, email, phone, company, plan, tags, notes } = req.body;

  const customer = await Customer.create({
    name,
    email,
    phone,
    company,
    plan,
    tags,
    notes,
    createdBy: req.user._id,
  });

  logger.info(`Customer created: ${customer.email} by ${req.user.email}`);

  res.status(201).json({
    success: true,
    message: 'Customer created successfully',
    data: customer,
  });
});

/**
 * List customers with search, plan filter, sorting, and pagination.
 * GET /api/v1/customers?search=&plan=&sort=&page=&limit=
 */
const getCustomers = asyncHandler(async (req, res) => {
  const { search, plan, sort = '-createdAt', page = 1, limit = 10 } = req.query;

  const filter = {};

  // Case-insensitive regex search on name, email, or company
  if (search && search.trim() !== '') {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { company: regex }];
  }

  if (plan) {
    filter.plan = plan;
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const skip = (pageNum - 1) * limitNum;

  const [customers, total] = await Promise.all([
    Customer.find(filter).sort(sort).skip(skip).limit(limitNum),
    Customer.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    message: 'Customers fetched successfully',
    data: customers,
    meta: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    },
  });
});

/**
 * Get a single customer by ID.
 * GET /api/v1/customers/:id
 */
const getCustomerById = asyncHandler(async (req, res) => {
  const customer = await Customer.findById(req.params.id);
  if (!customer) {
    throw new ApiError(404, 'Customer not found');
  }

  res.status(200).json({
    success: true,
    message: 'Customer fetched successfully',
    data: customer,
  });
});

/**
 * Update a customer by ID.
 * PUT /api/v1/customers/:id
 */
const updateCustomer = asyncHandler(async (req, res) => {
  const allowedFields = ['name', 'email', 'phone', 'company', 'plan', 'tags', 'notes'];
  const updates = {};
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  }

  const customer = await Customer.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });

  if (!customer) {
    throw new ApiError(404, 'Customer not found');
  }

  logger.info(`Customer updated: ${customer.email} by ${req.user.email}`);

  res.status(200).json({
    success: true,
    message: 'Customer updated successfully',
    data: customer,
  });
});

/**
 * Delete a customer by ID (admin only).
 * DELETE /api/v1/customers/:id
 */
const deleteCustomer = asyncHandler(async (req, res) => {
  const customer = await Customer.findByIdAndDelete(req.params.id);
  if (!customer) {
    throw new ApiError(404, 'Customer not found');
  }

  logger.info(`Customer deleted: ${customer.email} by ${req.user.email}`);

  res.status(200).json({
    success: true,
    message: 'Customer deleted successfully',
    data: null,
  });
});

module.exports = {
  createCustomer,
  getCustomers,
  getCustomerById,
  updateCustomer,
  deleteCustomer,
};

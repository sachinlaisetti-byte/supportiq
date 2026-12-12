/**
 * customers/customer.routes.js - Express routes for customer management.
 * Talks to: customers/customer.controller.js, middleware/ (auth, role, validate).
 */

const express = require('express');
const { body } = require('express-validator');
const customerController = require('./customer.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');
const validate = require('../middleware/validate.middleware');

const router = express.Router();

// All customer routes require authentication and admin/agent role
router.use(authenticate);
router.use(authorizeRoles('admin', 'agent'));

router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Customer name is required'),
    body('email').isEmail().withMessage('Valid customer email is required'),
    body('plan')
      .optional()
      .isIn(['free', 'pro', 'enterprise'])
      .withMessage('Plan must be free, pro, or enterprise'),
    validate,
  ],
  customerController.createCustomer
);

router.get('/', customerController.getCustomers);
router.get('/:id', customerController.getCustomerById);

router.put(
  '/:id',
  [
    body('email').optional().isEmail().withMessage('Valid email is required'),
    body('plan')
      .optional()
      .isIn(['free', 'pro', 'enterprise'])
      .withMessage('Plan must be free, pro, or enterprise'),
    validate,
  ],
  customerController.updateCustomer
);

router.delete('/:id', authorizeRoles('admin'), customerController.deleteCustomer);

module.exports = router;

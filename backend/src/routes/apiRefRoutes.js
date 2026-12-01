const express = require('express');
const { body } = require('express-validator');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  getApiReferences,
  getApiReferenceById,
  createApiReference,
  updateApiReference,
  deleteApiReference,
} = require('../controllers/apiRefController');

const router = express.Router();
router.use(protect);

const VALID_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'];
const VALID_AUTH_TYPES = ['None', 'Bearer Token', 'API Key', 'Basic Auth', 'OAuth 2.0', 'Custom'];

router.get('/', getApiReferences);
router.get('/:id', getApiReferenceById);
router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('API name is required').isLength({ max: 150 }),
    body('baseUrl').trim().notEmpty().withMessage('Base URL is required'),
    body('method').optional().isIn(VALID_METHODS).withMessage('Invalid HTTP method'),
    body('authType').optional().isIn(VALID_AUTH_TYPES).withMessage('Invalid auth type'),
  ],
  validate,
  createApiReference
);
router.put(
  '/:id',
  [
    body('name').optional().trim().notEmpty().withMessage('API name cannot be empty'),
    body('baseUrl').optional().trim().notEmpty().withMessage('Base URL cannot be empty'),
    body('method').optional().isIn(VALID_METHODS).withMessage('Invalid HTTP method'),
    body('authType').optional().isIn(VALID_AUTH_TYPES).withMessage('Invalid auth type'),
  ],
  validate,
  updateApiReference
);
router.delete('/:id', deleteApiReference);

module.exports = router;

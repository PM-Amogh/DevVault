const express = require('express');
const { body } = require('express-validator');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  getSnippets,
  getSnippetById,
  createSnippet,
  updateSnippet,
  deleteSnippet,
} = require('../controllers/snippetController');

const router = express.Router();
router.use(protect);

const snippetRules = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 150 }),
  body('language').trim().notEmpty().withMessage('Language is required'),
  body('code').notEmpty().withMessage('Code is required'),
];

router.get('/', getSnippets);
router.get('/:id', getSnippetById);
router.post('/', snippetRules, validate, createSnippet);
router.put(
  '/:id',
  [
    body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
    body('language').optional().trim().notEmpty().withMessage('Language cannot be empty'),
    body('code').optional().notEmpty().withMessage('Code cannot be empty'),
  ],
  validate,
  updateSnippet
);
router.delete('/:id', deleteSnippet);

module.exports = router;

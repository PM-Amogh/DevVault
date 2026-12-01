const express = require('express');
const { body } = require('express-validator');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  getCollections,
  getCollectionById,
  createCollection,
  updateCollection,
  deleteCollection,
  addResourceToCollection,
  removeResourceFromCollection,
} = require('../controllers/collectionController');

const router = express.Router();
router.use(protect);

router.get('/', getCollections);
router.get('/:id', getCollectionById);
router.post(
  '/',
  [body('name').trim().notEmpty().withMessage('Collection name is required').isLength({ max: 120 })],
  validate,
  createCollection
);
router.put(
  '/:id',
  [body('name').optional().trim().notEmpty().withMessage('Collection name cannot be empty')],
  validate,
  updateCollection
);
router.delete('/:id', deleteCollection);

router.post(
  '/:id/resources',
  [
    body('resourceType')
      .isIn(['snippet', 'note', 'api'])
      .withMessage('resourceType must be snippet, note, or api'),
    body('resourceId').isMongoId().withMessage('Valid resourceId is required'),
  ],
  validate,
  addResourceToCollection
);
router.delete('/:id/resources/:resourceType/:resourceId', removeResourceFromCollection);

module.exports = router;

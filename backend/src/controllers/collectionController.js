const Collection = require('../models/Collection');
const Snippet = require('../models/Snippet');
const Note = require('../models/Note');
const APIReference = require('../models/APIReference');
const { logActivity } = require('../utils/activityLogger');

const RESOURCE_MAP = {
  snippet: { field: 'snippets', model: Snippet, label: 'Snippet' },
  note: { field: 'notes', model: Note, label: 'Note' },
  api: { field: 'apiReferences', model: APIReference, label: 'API Reference' },
};

const formatCollection = (col) => {
  const obj = col.toObject ? col.toObject() : col;
  const snippetsCount = obj.snippets?.length || 0;
  const notesCount = obj.notes?.length || 0;
  const apisCount = obj.apiReferences?.length || 0;
  return {
    ...obj,
    counts: {
      snippets: snippetsCount,
      notes: notesCount,
      apiReferences: apisCount,
      total: snippetsCount + notesCount + apisCount,
    },
  };
};

const getCollections = async (req, res, next) => {
  try {
    const collections = await Collection.find({ user: req.user._id }).sort({ updatedAt: -1 });
    res.status(200).json({
      success: true,
      count: collections.length,
      collections: collections.map(formatCollection),
    });
  } catch (error) {
    next(error);
  }
};

const getCollectionById = async (req, res, next) => {
  try {
    const collection = await Collection.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { lastAccessedAt: new Date() },
      { new: true }
    )
      .populate('snippets')
      .populate('notes')
      .populate('apiReferences');

    if (!collection) {
      return res.status(404).json({ success: false, message: 'Collection not found' });
    }

    res.status(200).json({ success: true, collection: formatCollection(collection) });
  } catch (error) {
    next(error);
  }
};

const createCollection = async (req, res, next) => {
  try {
    const { name, description, color } = req.body;
    const collection = await Collection.create({
      user: req.user._id,
      name,
      description,
      color: color || '#8b5cf6',
    });

    await logActivity({
      userId: req.user._id,
      action: 'created',
      resourceType: 'collection',
      resourceId: collection._id,
      resourceTitle: collection.name,
    });

    res.status(201).json({ success: true, collection: formatCollection(collection) });
  } catch (error) {
    next(error);
  }
};

const updateCollection = async (req, res, next) => {
  try {
    const { name, description, color } = req.body;
    const collection = await Collection.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      {
        ...(name !== undefined ? { name } : {}),
        ...(description !== undefined ? { description } : {}),
        ...(color !== undefined ? { color } : {}),
        lastAccessedAt: new Date(),
      },
      { new: true, runValidators: true }
    );

    if (!collection) {
      return res.status(404).json({ success: false, message: 'Collection not found' });
    }

    await logActivity({
      userId: req.user._id,
      action: 'updated',
      resourceType: 'collection',
      resourceId: collection._id,
      resourceTitle: collection.name,
    });

    res.status(200).json({ success: true, collection: formatCollection(collection) });
  } catch (error) {
    next(error);
  }
};

const deleteCollection = async (req, res, next) => {
  try {
    const collection = await Collection.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!collection) {
      return res.status(404).json({ success: false, message: 'Collection not found' });
    }

    await logActivity({
      userId: req.user._id,
      action: 'deleted',
      resourceType: 'collection',
      resourceId: collection._id,
      resourceTitle: collection.name,
    });

    res.status(200).json({ success: true, message: 'Collection deleted' });
  } catch (error) {
    next(error);
  }
};

const addResourceToCollection = async (req, res, next) => {
  try {
    const { resourceType, resourceId } = req.body;
    const mapping = RESOURCE_MAP[resourceType];
    if (!mapping) {
      return res.status(400).json({ success: false, message: 'Invalid resourceType' });
    }

    const resource = await mapping.model.findOne({
      _id: resourceId,
      user: req.user._id,
    });
    if (!resource) {
      return res.status(404).json({ success: false, message: `${mapping.label} not found` });
    }

    const collection = await Collection.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { $addToSet: { [mapping.field]: resourceId }, lastAccessedAt: new Date() },
      { new: true }
    )
      .populate('snippets')
      .populate('notes')
      .populate('apiReferences');

    if (!collection) {
      return res.status(404).json({ success: false, message: 'Collection not found' });
    }

    await logActivity({
      userId: req.user._id,
      action: 'updated',
      resourceType: 'collection',
      resourceId: collection._id,
      resourceTitle: collection.name,
    });

    res.status(200).json({ success: true, collection: formatCollection(collection) });
  } catch (error) {
    next(error);
  }
};

const removeResourceFromCollection = async (req, res, next) => {
  try {
    const { resourceType, resourceId } = req.params;
    const mapping = RESOURCE_MAP[resourceType];
    if (!mapping) {
      return res.status(400).json({ success: false, message: 'Invalid resourceType' });
    }

    const collection = await Collection.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { $pull: { [mapping.field]: resourceId }, lastAccessedAt: new Date() },
      { new: true }
    )
      .populate('snippets')
      .populate('notes')
      .populate('apiReferences');

    if (!collection) {
      return res.status(404).json({ success: false, message: 'Collection not found' });
    }

    await logActivity({
      userId: req.user._id,
      action: 'updated',
      resourceType: 'collection',
      resourceId: collection._id,
      resourceTitle: collection.name,
    });

    res.status(200).json({ success: true, collection: formatCollection(collection) });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCollections,
  getCollectionById,
  createCollection,
  updateCollection,
  deleteCollection,
  addResourceToCollection,
  removeResourceFromCollection,
};

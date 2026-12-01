const APIReference = require('../models/APIReference');
const Collection = require('../models/Collection');
const { logActivity } = require('../utils/activityLogger');
const { escapeRegex, normalizeTags } = require('../utils/queryHelpers');

const getApiReferences = async (req, res, next) => {
  try {
    const { search, method, authType } = req.query;
    const filter = { user: req.user._id };

    if (method && method !== 'all') {
      filter.method = method.toUpperCase().trim();
    }
    if (authType && authType !== 'all') {
      filter.authType = authType.trim();
    }
    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [
        { name: regex },
        { description: regex },
        { baseUrl: regex },
        { endpoint: regex },
        { tags: regex },
      ];
    }

    const apis = await APIReference.find(filter).sort({ updatedAt: -1 });
    res.status(200).json({ success: true, count: apis.length, apis });
  } catch (error) {
    next(error);
  }
};

const getApiReferenceById = async (req, res, next) => {
  try {
    const api = await APIReference.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { lastAccessedAt: new Date() },
      { new: true }
    );

    if (!api) {
      return res.status(404).json({ success: false, message: 'API reference not found' });
    }

    await logActivity({
      userId: req.user._id,
      action: 'accessed',
      resourceType: 'api',
      resourceId: api._id,
      resourceTitle: api.name,
    });

    res.status(200).json({ success: true, api });
  } catch (error) {
    next(error);
  }
};

const createApiReference = async (req, res, next) => {
  try {
    const {
      name,
      description,
      baseUrl,
      endpoint,
      method,
      authType,
      headers,
      exampleRequest,
      exampleResponse,
      tags,
    } = req.body;

    const api = await APIReference.create({
      user: req.user._id,
      name,
      description,
      baseUrl,
      endpoint: endpoint || '/',
      method: method || 'GET',
      authType: authType || 'None',
      headers: Array.isArray(headers) ? headers.filter((h) => h.key?.trim()) : [],
      exampleRequest: exampleRequest || '',
      exampleResponse: exampleResponse || '',
      tags: normalizeTags(tags),
    });

    await logActivity({
      userId: req.user._id,
      action: 'created',
      resourceType: 'api',
      resourceId: api._id,
      resourceTitle: api.name,
    });

    res.status(201).json({ success: true, api });
  } catch (error) {
    next(error);
  }
};

const updateApiReference = async (req, res, next) => {
  try {
    const updates = { ...req.body, lastAccessedAt: new Date() };
    if (req.body.tags !== undefined) {
      updates.tags = normalizeTags(req.body.tags);
    }
    if (Array.isArray(req.body.headers)) {
      updates.headers = req.body.headers.filter((h) => h.key?.trim());
    }

    const api = await APIReference.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      updates,
      { new: true, runValidators: true }
    );

    if (!api) {
      return res.status(404).json({ success: false, message: 'API reference not found' });
    }

    await logActivity({
      userId: req.user._id,
      action: 'updated',
      resourceType: 'api',
      resourceId: api._id,
      resourceTitle: api.name,
    });

    res.status(200).json({ success: true, api });
  } catch (error) {
    next(error);
  }
};

const deleteApiReference = async (req, res, next) => {
  try {
    const api = await APIReference.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!api) {
      return res.status(404).json({ success: false, message: 'API reference not found' });
    }

    await Collection.updateMany(
      { user: req.user._id },
      { $pull: { apiReferences: api._id } }
    );

    await logActivity({
      userId: req.user._id,
      action: 'deleted',
      resourceType: 'api',
      resourceId: api._id,
      resourceTitle: api.name,
    });

    res.status(200).json({ success: true, message: 'API reference deleted' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getApiReferences,
  getApiReferenceById,
  createApiReference,
  updateApiReference,
  deleteApiReference,
};

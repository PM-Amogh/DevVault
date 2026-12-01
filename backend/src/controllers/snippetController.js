const Snippet = require('../models/Snippet');
const Collection = require('../models/Collection');
const { logActivity } = require('../utils/activityLogger');
const { escapeRegex, normalizeTags } = require('../utils/queryHelpers');

const getSnippets = async (req, res, next) => {
  try {
    const { search, language, category, tag } = req.query;
    const filter = { user: req.user._id };

    if (language && language !== 'all') {
      filter.language = language.toLowerCase().trim();
    }
    if (category && category !== 'all') {
      filter.category = category.trim();
    }
    if (tag) {
      filter.tags = { $in: [new RegExp(`^${escapeRegex(tag.trim())}$`, 'i')] };
    }
    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [
        { title: regex },
        { description: regex },
        { tags: regex },
        { language: regex },
      ];
    }

    const snippets = await Snippet.find(filter).sort({ updatedAt: -1 });
    res.status(200).json({ success: true, count: snippets.length, snippets });
  } catch (error) {
    next(error);
  }
};

const getSnippetById = async (req, res, next) => {
  try {
    const snippet = await Snippet.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { lastAccessedAt: new Date() },
      { new: true }
    );

    if (!snippet) {
      return res.status(404).json({ success: false, message: 'Snippet not found' });
    }

    await logActivity({
      userId: req.user._id,
      action: 'accessed',
      resourceType: 'snippet',
      resourceId: snippet._id,
      resourceTitle: snippet.title,
    });

    res.status(200).json({ success: true, snippet });
  } catch (error) {
    next(error);
  }
};

const createSnippet = async (req, res, next) => {
  try {
    const { title, description, language, code, tags, category } = req.body;
    const snippet = await Snippet.create({
      user: req.user._id,
      title,
      description,
      language,
      code,
      tags: normalizeTags(tags),
      category: category || 'General',
    });

    await logActivity({
      userId: req.user._id,
      action: 'created',
      resourceType: 'snippet',
      resourceId: snippet._id,
      resourceTitle: snippet.title,
    });

    res.status(201).json({ success: true, snippet });
  } catch (error) {
    next(error);
  }
};

const updateSnippet = async (req, res, next) => {
  try {
    const updates = { ...req.body, lastAccessedAt: new Date() };
    if (req.body.tags !== undefined) {
      updates.tags = normalizeTags(req.body.tags);
    }

    const snippet = await Snippet.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      updates,
      { new: true, runValidators: true }
    );

    if (!snippet) {
      return res.status(404).json({ success: false, message: 'Snippet not found' });
    }

    await logActivity({
      userId: req.user._id,
      action: 'updated',
      resourceType: 'snippet',
      resourceId: snippet._id,
      resourceTitle: snippet.title,
    });

    res.status(200).json({ success: true, snippet });
  } catch (error) {
    next(error);
  }
};

const deleteSnippet = async (req, res, next) => {
  try {
    const snippet = await Snippet.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!snippet) {
      return res.status(404).json({ success: false, message: 'Snippet not found' });
    }

    await Collection.updateMany(
      { user: req.user._id },
      { $pull: { snippets: snippet._id } }
    );

    await logActivity({
      userId: req.user._id,
      action: 'deleted',
      resourceType: 'snippet',
      resourceId: snippet._id,
      resourceTitle: snippet.title,
    });

    res.status(200).json({ success: true, message: 'Snippet deleted' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSnippets,
  getSnippetById,
  createSnippet,
  updateSnippet,
  deleteSnippet,
};

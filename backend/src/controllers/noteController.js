const Note = require('../models/Note');
const Collection = require('../models/Collection');
const { logActivity } = require('../utils/activityLogger');
const { escapeRegex, normalizeTags } = require('../utils/queryHelpers');

const getNotes = async (req, res, next) => {
  try {
    const { search, category, tag } = req.query;
    const filter = { user: req.user._id };

    if (category && category !== 'all') {
      filter.category = category.trim();
    }
    if (tag) {
      filter.tags = { $in: [new RegExp(`^${escapeRegex(tag.trim())}$`, 'i')] };
    }
    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ title: regex }, { content: regex }, { tags: regex }];
    }

    const notes = await Note.find(filter).sort({ updatedAt: -1 });
    res.status(200).json({ success: true, count: notes.length, notes });
  } catch (error) {
    next(error);
  }
};

const getNoteById = async (req, res, next) => {
  try {
    const note = await Note.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { lastAccessedAt: new Date() },
      { new: true }
    );

    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found' });
    }

    await logActivity({
      userId: req.user._id,
      action: 'accessed',
      resourceType: 'note',
      resourceId: note._id,
      resourceTitle: note.title,
    });

    res.status(200).json({ success: true, note });
  } catch (error) {
    next(error);
  }
};

const createNote = async (req, res, next) => {
  try {
    const { title, content, category, tags } = req.body;
    const note = await Note.create({
      user: req.user._id,
      title,
      content,
      category: category || 'General',
      tags: normalizeTags(tags),
    });

    await logActivity({
      userId: req.user._id,
      action: 'created',
      resourceType: 'note',
      resourceId: note._id,
      resourceTitle: note.title,
    });

    res.status(201).json({ success: true, note });
  } catch (error) {
    next(error);
  }
};

const updateNote = async (req, res, next) => {
  try {
    const updates = { ...req.body, lastAccessedAt: new Date() };
    if (req.body.tags !== undefined) {
      updates.tags = normalizeTags(req.body.tags);
    }

    const note = await Note.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      updates,
      { new: true, runValidators: true }
    );

    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found' });
    }

    await logActivity({
      userId: req.user._id,
      action: 'updated',
      resourceType: 'note',
      resourceId: note._id,
      resourceTitle: note.title,
    });

    res.status(200).json({ success: true, note });
  } catch (error) {
    next(error);
  }
};

const deleteNote = async (req, res, next) => {
  try {
    const note = await Note.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found' });
    }

    await Collection.updateMany(
      { user: req.user._id },
      { $pull: { notes: note._id } }
    );

    await logActivity({
      userId: req.user._id,
      action: 'deleted',
      resourceType: 'note',
      resourceId: note._id,
      resourceTitle: note.title,
    });

    res.status(200).json({ success: true, message: 'Note deleted' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getNotes,
  getNoteById,
  createNote,
  updateNote,
  deleteNote,
};

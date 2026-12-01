const Snippet = require('../models/Snippet');
const Note = require('../models/Note');
const APIReference = require('../models/APIReference');
const { escapeRegex } = require('../utils/queryHelpers');

/**
 * GET /api/search?q=...
 * Searches snippets, notes, and API references by title/name, description/content, and tags.
 */
const globalSearch = async (req, res, next) => {
  try {
    const query = (req.query.q || '').trim();
    if (!query) {
      return res.status(200).json({
        success: true,
        query: '',
        total: 0,
        results: { snippets: [], notes: [], apis: [] },
      });
    }

    const regex = new RegExp(escapeRegex(query), 'i');
    const userId = req.user._id;

    const [snippets, notes, apis] = await Promise.all([
      Snippet.find({
        user: userId,
        $or: [{ title: regex }, { description: regex }, { tags: regex }, { language: regex }],
      })
        .sort({ updatedAt: -1 })
        .limit(20),
      Note.find({
        user: userId,
        $or: [{ title: regex }, { content: regex }, { tags: regex }, { category: regex }],
      })
        .sort({ updatedAt: -1 })
        .limit(20),
      APIReference.find({
        user: userId,
        $or: [
          { name: regex },
          { description: regex },
          { baseUrl: regex },
          { endpoint: regex },
          { tags: regex },
        ],
      })
        .sort({ updatedAt: -1 })
        .limit(20),
    ]);

    res.status(200).json({
      success: true,
      query,
      total: snippets.length + notes.length + apis.length,
      results: { snippets, notes, apis },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { globalSearch };

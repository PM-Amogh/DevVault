const Snippet = require('../models/Snippet');
const Note = require('../models/Note');
const APIReference = require('../models/APIReference');
const Collection = require('../models/Collection');
const Activity = require('../models/Activity');

/**
 * GET /api/dashboard
 * Returns resource counts, recently accessed items, and recent activity.
 */
const getDashboardData = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const [
      snippetCount,
      noteCount,
      apiCount,
      collectionCount,
      recentSnippets,
      recentNotes,
      recentApis,
      recentActivity,
    ] = await Promise.all([
      Snippet.countDocuments({ user: userId }),
      Note.countDocuments({ user: userId }),
      APIReference.countDocuments({ user: userId }),
      Collection.countDocuments({ user: userId }),
      Snippet.find({ user: userId })
        .sort({ lastAccessedAt: -1 })
        .limit(4)
        .select('title language category lastAccessedAt updatedAt'),
      Note.find({ user: userId })
        .sort({ lastAccessedAt: -1 })
        .limit(4)
        .select('title category lastAccessedAt updatedAt'),
      APIReference.find({ user: userId })
        .sort({ lastAccessedAt: -1 })
        .limit(4)
        .select('name method baseUrl endpoint lastAccessedAt updatedAt'),
      Activity.find({ user: userId }).sort({ createdAt: -1 }).limit(12),
    ]);

    const recentlyAccessed = [
      ...recentSnippets.map((s) => ({
        _id: s._id,
        type: 'snippet',
        title: s.title,
        subtitle: s.language,
        lastAccessedAt: s.lastAccessedAt,
      })),
      ...recentNotes.map((n) => ({
        _id: n._id,
        type: 'note',
        title: n.title,
        subtitle: n.category,
        lastAccessedAt: n.lastAccessedAt,
      })),
      ...recentApis.map((a) => ({
        _id: a._id,
        type: 'api',
        title: a.name,
        subtitle: `${a.method} ${a.endpoint || '/'}`,
        lastAccessedAt: a.lastAccessedAt,
      })),
    ]
      .sort((a, b) => new Date(b.lastAccessedAt) - new Date(a.lastAccessedAt))
      .slice(0, 8);

    res.status(200).json({
      success: true,
      counts: {
        snippets: snippetCount,
        notes: noteCount,
        apis: apiCount,
        collections: collectionCount,
      },
      recentlyAccessed,
      recentActivity,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDashboardData };

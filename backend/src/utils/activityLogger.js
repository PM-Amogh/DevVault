const Activity = require('../models/Activity');

/**
 * Record user activity without blocking the primary request on failure.
 */
const logActivity = async ({ userId, action, resourceType, resourceId, resourceTitle }) => {
  try {
    await Activity.create({
      user: userId,
      action,
      resourceType,
      resourceId,
      resourceTitle,
    });
  } catch (err) {
    if (process.env.NODE_ENV !== 'test') {
      console.error('Activity log failed:', err.message);
    }
  }
};

module.exports = { logActivity };

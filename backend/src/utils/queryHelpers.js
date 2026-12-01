/**
 * Escape special regex characters in user-supplied search strings.
 */
const escapeRegex = (value = '') => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Normalize a tags array or comma-separated string into unique trimmed tags.
 */
const normalizeTags = (tags) => {
  if (!tags) return [];
  const list = Array.isArray(tags) ? tags : String(tags).split(',');
  return [...new Set(list.map((t) => String(t).trim()).filter(Boolean))];
};

module.exports = { escapeRegex, normalizeTags };

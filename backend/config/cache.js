const NodeCache = require('node-cache');

/**
 * Shared in-memory cache instance with 60-second TTL.
 */
const doctorCache = new NodeCache({ stdTTL: 60 });

module.exports = doctorCache;

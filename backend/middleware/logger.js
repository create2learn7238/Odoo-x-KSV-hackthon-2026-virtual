const db = require('../db/knex');

const logActivity = async ({ userId, action, entityType, entityId, metadata, req }) => {
  try {
    // Safely serialize metadata
    let safeMetadata = null;
    if (metadata !== undefined && metadata !== null) {
      if (typeof metadata === 'string') {
        safeMetadata = metadata;
      } else {
        safeMetadata = JSON.stringify(metadata);
      }
    }

    await db('activity_logs').insert({
      user_id:     userId   || null,
      action:      action,
      entity_type: entityType || null,
      entity_id:   entityId  || null,
      metadata:    safeMetadata,
      ip_address:  req?.ip   || null,
    });
  } catch (err) {
    // Never crash the app due to logging failure
    console.error('⚠️  Activity log error:', err.message);
  }
};

module.exports = { logActivity };

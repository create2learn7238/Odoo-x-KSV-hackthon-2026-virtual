const express = require('express');
const router = express.Router();
const db = require('../db/knex');
const { auth, authorize } = require('../middleware/auth');

// GET /api/logs
router.get('/', auth, authorize('admin', 'manager'), async (req, res) => {
  try {
    const { entity_type, user_id, page = 1, limit = 50 } = req.query;

    let query = db('activity_logs')
      .leftJoin('users', 'activity_logs.user_id', 'users.id')
      .select(
        'activity_logs.id',
        'activity_logs.user_id',
        'activity_logs.action',
        'activity_logs.entity_type',
        'activity_logs.entity_id',
        'activity_logs.metadata',
        'activity_logs.ip_address',
        'activity_logs.created_at',
        'users.name as user_name',
        'users.role as user_role'
      )
      .orderBy('activity_logs.created_at', 'desc');

    if (entity_type) query = query.where('activity_logs.entity_type', entity_type);
    if (user_id) query = query.where('activity_logs.user_id', user_id);

    // Count separately
    let countQ = db('activity_logs');
    if (entity_type) countQ = countQ.where('entity_type', entity_type);
    if (user_id) countQ = countQ.where('user_id', user_id);
    const totalResult = await countQ.count('id as c').first();

    const logs = await query
      .limit(Number(limit))
      .offset((Number(page) - 1) * Number(limit));

    res.json({ logs, total: Number(totalResult.c) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;

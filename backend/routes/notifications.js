const express = require('express');
const router = express.Router();
const db = require('../db/knex');
const { auth } = require('../middleware/auth');

// GET /api/notifications
router.get('/', auth, async (req, res) => {
  try {
    const notifications = await db('notifications').where({ user_id: req.user.id }).orderBy('created_at', 'desc').limit(50);
    const unread = await db('notifications').where({ user_id: req.user.id, is_read: false }).count('id as c').first();
    res.json({ notifications, unread_count: Number(unread.c) });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// PUT /api/notifications/:id/read
router.put('/:id/read', auth, async (req, res) => {
  try {
    await db('notifications').where({ id: req.params.id, user_id: req.user.id }).update({ is_read: true });
    res.json({ message: 'Marked as read' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// PUT /api/notifications/read-all
router.put('/read-all', auth, async (req, res) => {
  try {
    await db('notifications').where({ user_id: req.user.id, is_read: false }).update({ is_read: true });
    res.json({ message: 'All marked as read' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// DELETE /api/notifications/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    await db('notifications').where({ id: req.params.id, user_id: req.user.id }).del();
    res.json({ message: 'Notification deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;

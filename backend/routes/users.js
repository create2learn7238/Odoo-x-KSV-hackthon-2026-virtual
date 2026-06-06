const express = require('express');
const router = express.Router();
const db = require('../db/knex');
const { auth, authorize } = require('../middleware/auth');

const SAFE_FIELDS = ['id', 'name', 'email', 'role', 'phone', 'department', 'is_active', 'created_at'];

// GET /api/users — Admin only
router.get('/', auth, authorize('admin'), async (req, res) => {
  try {
    const users = await db('users').select(...SAFE_FIELDS).orderBy('created_at', 'desc');
    res.json(users);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// GET /api/users/:id
router.get('/:id', auth, async (req, res) => {
  try {
    // Users can only view their own profile unless admin
    if (req.user.id !== req.params.id && req.user.role !== 'admin')
      return res.status(403).json({ message: 'Forbidden' });

    const user = await db('users').where({ id: req.params.id }).select(...SAFE_FIELDS).first();
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// PUT /api/users/:id — User updates own profile; admin updates anyone
router.put('/:id', auth, async (req, res) => {
  try {
    if (req.user.id !== req.params.id && req.user.role !== 'admin')
      return res.status(403).json({ message: 'Forbidden' });

    const { name, phone, department } = req.body;
    if (!name) return res.status(400).json({ message: 'Name is required' });

    const [updated] = await db('users')
      .where({ id: req.params.id })
      .update({ name, phone: phone || null, department: department || null })
      .returning(SAFE_FIELDS);

    if (!updated) return res.status(404).json({ message: 'User not found' });
    res.json(updated);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// PUT /api/users/:id/status — Admin only
router.put('/:id/status', auth, authorize('admin'), async (req, res) => {
  try {
    const { is_active } = req.body;
    if (typeof is_active !== 'boolean')
      return res.status(400).json({ message: 'is_active must be a boolean' });

    // Prevent admin from deactivating themselves
    if (req.user.id === req.params.id && !is_active)
      return res.status(400).json({ message: 'You cannot deactivate your own account' });

    await db('users').where({ id: req.params.id }).update({ is_active });
    res.json({ message: `User ${is_active ? 'activated' : 'deactivated'} successfully` });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// DELETE /api/users/:id — Admin only
router.delete('/:id', auth, authorize('admin'), async (req, res) => {
  try {
    // Prevent admin from deleting themselves
    if (req.user.id === req.params.id)
      return res.status(400).json({ message: 'You cannot delete your own account' });

    const deleted = await db('users').where({ id: req.params.id }).del();
    if (!deleted) return res.status(404).json({ message: 'User not found' });
    res.json({ message: 'User deleted successfully' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;

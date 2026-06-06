const express = require('express');
const router = express.Router();
const db = require('../db/knex');
const { auth, authorize } = require('../middleware/auth');
const { logActivity } = require('../middleware/logger');

// GET /api/vendors
router.get('/', auth, async (req, res) => {
  try {
    const { search, status, category, page = 1, limit = 20 } = req.query;

    let query = db('vendors')
      .select(
        'id', 'name', 'email', 'phone', 'company_name',
        'gst_number', 'pan_number', 'category', 'address',
        'city', 'state', 'pincode', 'country', 'website',
        'contact_person', 'status', 'rating', 'total_orders', 'created_at'
      )
      .orderBy('created_at', 'desc');

    if (search) {
      query = query.where(function () {
        this.whereILike('name', `%${search}%`)
          .orWhereILike('email', `%${search}%`)
          .orWhereILike('company_name', `%${search}%`);
      });
    }
    if (status) query = query.where({ status });
    if (category) query = query.whereILike('category', `%${category}%`);

    // Count separately
    let countQ = db('vendors');
    if (status) countQ = countQ.where({ status });
    if (category) countQ = countQ.whereILike('category', `%${category}%`);
    if (search) {
      countQ = countQ.where(function () {
        this.whereILike('name', `%${search}%`)
          .orWhereILike('email', `%${search}%`)
          .orWhereILike('company_name', `%${search}%`);
      });
    }
    const totalResult = await countQ.count('id as c').first();

    const vendors = await query
      .limit(Number(limit))
      .offset((Number(page) - 1) * Number(limit));

    res.json({
      vendors,
      total: Number(totalResult.c),
      page: Number(page),
      limit: Number(limit),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/vendors/categories
router.get('/categories', auth, async (req, res) => {
  try {
    const rows = await db('vendors')
      .distinct('category')
      .whereNotNull('category')
      .orderBy('category');
    res.json(rows.map((r) => r.category));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/vendors/:id
router.get('/:id', auth, async (req, res) => {
  try {
    const vendor = await db('vendors').where({ id: req.params.id }).first();
    if (!vendor) return res.status(404).json({ message: 'Vendor not found' });
    res.json(vendor);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/vendors
router.post('/', auth, authorize('admin', 'procurement_officer'), async (req, res) => {
  try {
    const {
      name, email, phone, company_name, gst_number, pan_number,
      category, address, city, state, pincode, country, website, contact_person,
    } = req.body;

    if (!name || !email) return res.status(400).json({ message: 'Name and email are required' });

    // Check duplicate email
    const existing = await db('vendors').where({ email }).first();
    if (existing) return res.status(409).json({ message: 'A vendor with this email already exists' });

    const [vendor] = await db('vendors').insert({
      name, email, phone, company_name, gst_number, pan_number,
      category, address, city, state, pincode,
      country: country || 'India',
      website, contact_person,
      status: 'active',
      created_by: req.user.id,
    }).returning('*');

    await logActivity({
      userId: req.user.id,
      action: 'Created vendor',
      entityType: 'vendor',
      entityId: vendor.id,
      metadata: { name },
      req,
    });

    res.status(201).json(vendor);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/vendors/:id
router.put('/:id', auth, authorize('admin', 'procurement_officer'), async (req, res) => {
  try {
    const allowed = [
      'name', 'email', 'phone', 'company_name', 'gst_number', 'pan_number',
      'category', 'address', 'city', 'state', 'pincode', 'country',
      'website', 'contact_person', 'status',
    ];
    const updates = {};
    allowed.forEach((k) => {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    });

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: 'No valid fields to update' });
    }

    const [vendor] = await db('vendors')
      .where({ id: req.params.id })
      .update(updates)
      .returning('*');

    if (!vendor) return res.status(404).json({ message: 'Vendor not found' });

    await logActivity({
      userId: req.user.id,
      action: 'Updated vendor',
      entityType: 'vendor',
      entityId: vendor.id,
      req,
    });

    res.json(vendor);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/vendors/:id/rating
router.put('/:id/rating', auth, async (req, res) => {
  try {
    const { rating } = req.body;
    if (rating < 0 || rating > 5) {
      return res.status(400).json({ message: 'Rating must be between 0 and 5' });
    }
    const [vendor] = await db('vendors')
      .where({ id: req.params.id })
      .update({ rating })
      .returning('*');
    res.json(vendor);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/vendors/:id
router.delete('/:id', auth, authorize('admin'), async (req, res) => {
  try {
    const vendor = await db('vendors').where({ id: req.params.id }).first();
    if (!vendor) return res.status(404).json({ message: 'Vendor not found' });

    await db('vendors').where({ id: req.params.id }).del();

    await logActivity({
      userId: req.user.id,
      action: 'Deleted vendor',
      entityType: 'vendor',
      entityId: req.params.id,
      metadata: { name: vendor.name },
      req,
    });

    res.json({ message: 'Vendor deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;

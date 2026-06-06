const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../db/knex');
const { auth, authorize } = require('../middleware/auth');
const { logActivity } = require('../middleware/logger');
const { generateRFQNumber } = require('../utils/generateNumbers');

// File upload setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '../uploads/rfq');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

// GET /api/rfqs
router.get('/', auth, async (req, res) => {
  try {
    const { status, search, page = 1, limit = 20 } = req.query;

    let query = db('rfqs')
      .select(
        'rfqs.id',
        'rfqs.rfq_number',
        'rfqs.title',
        'rfqs.description',
        'rfqs.status',
        'rfqs.deadline',
        'rfqs.department',
        'rfqs.notes',
        'rfqs.created_by',
        'rfqs.created_at',
        'rfqs.updated_at'
      )
      .orderBy('rfqs.created_at', 'desc');

    if (req.user.role === 'vendor') {
      const vendorRFQIds = await db('rfq_vendors')
        .where({ vendor_id: req.user.id })
        .pluck('rfq_id');
      query = query.whereIn('rfqs.id', vendorRFQIds);
    }

    if (status) query = query.where('rfqs.status', status);
    if (search) query = query.whereILike('rfqs.title', `%${search}%`);

    // Count separately
    let countQuery = db('rfqs');
    if (status) countQuery = countQuery.where('status', status);
    if (search) countQuery = countQuery.whereILike('title', `%${search}%`);
    const totalResult = await countQuery.count('id as c').first();

    const rfqs = await query
      .limit(Number(limit))
      .offset((Number(page) - 1) * Number(limit));

    // Attach vendor count and quotation count per RFQ
    for (const rfq of rfqs) {
      const vc = await db('rfq_vendors').where({ rfq_id: rfq.id }).count('id as c').first();
      const qc = await db('quotations').where({ rfq_id: rfq.id }).count('id as c').first();
      rfq.vendor_count = Number(vc.c);
      rfq.quotation_count = Number(qc.c);
    }

    res.json({
      rfqs,
      total: Number(totalResult.c),
      page: Number(page),
      limit: Number(limit),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/rfqs/:id
router.get('/:id', auth, async (req, res) => {
  try {
    const rfq = await db('rfqs').where({ id: req.params.id }).first();
    if (!rfq) return res.status(404).json({ message: 'RFQ not found' });

    rfq.items = await db('rfq_items').where({ rfq_id: rfq.id });

    rfq.vendors = await db('rfq_vendors')
      .where('rfq_vendors.rfq_id', rfq.id)
      .join('vendors', 'rfq_vendors.vendor_id', 'vendors.id')
      .select(
        'vendors.id',
        'vendors.name',
        'vendors.email',
        'vendors.phone',
        'vendors.category',
        'vendors.status',
        'rfq_vendors.status as invite_status'
      );

    rfq.attachments = await db('rfq_attachments').where({ rfq_id: rfq.id });

    rfq.quotations = await db('quotations')
      .where('quotations.rfq_id', rfq.id)
      .join('vendors', 'quotations.vendor_id', 'vendors.id')
      .select(
        'quotations.id',
        'quotations.quotation_number',
        'quotations.total_amount',
        'quotations.delivery_days',
        'quotations.status',
        'quotations.created_at',
        'vendors.name as vendor_name'
      );

    res.json(rfq);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/rfqs
router.post('/', auth, authorize('admin', 'procurement_officer'), upload.array('attachments', 5), async (req, res) => {
  try {
    const { title, description, deadline, department, notes, vendor_ids, items } = req.body;
    if (!title) return res.status(400).json({ message: 'Title is required' });

    const rfq_number = await generateRFQNumber();
    const [rfq] = await db('rfqs').insert({
      rfq_number, title, description, deadline, department, notes, created_by: req.user.id,
    }).returning('*');

    // Items
    const parsedItems = typeof items === 'string' ? JSON.parse(items) : items || [];
    if (parsedItems.length > 0) {
      await db('rfq_items').insert(parsedItems.map((i) => ({ ...i, rfq_id: rfq.id })));
    }

    // Vendors
    const parsedVendors = typeof vendor_ids === 'string' ? JSON.parse(vendor_ids) : vendor_ids || [];
    if (parsedVendors.length > 0) {
      await db('rfq_vendors').insert(parsedVendors.map((v) => ({ rfq_id: rfq.id, vendor_id: v })));
    }

    // Attachments
    if (req.files?.length > 0) {
      await db('rfq_attachments').insert(req.files.map((f) => ({
        rfq_id: rfq.id,
        filename: f.filename,
        original_name: f.originalname,
        mime_type: f.mimetype,
        size: f.size,
      })));
    }

    const io = req.app.get('io');
    if (io) io.emit('rfq-created', { rfq_number, title });

    await logActivity({
      userId: req.user.id,
      action: 'Created RFQ',
      entityType: 'rfq',
      entityId: rfq.id,
      metadata: { rfq_number },
      req,
    });

    res.status(201).json(rfq);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/rfqs/:id
router.put('/:id', auth, authorize('admin', 'procurement_officer'), async (req, res) => {
  try {
    const { title, description, deadline, department, notes, status } = req.body;
    const [rfq] = await db('rfqs')
      .where({ id: req.params.id })
      .update({ title, description, deadline, department, notes, status })
      .returning('*');

    if (!rfq) return res.status(404).json({ message: 'RFQ not found' });

    await logActivity({
      userId: req.user.id,
      action: 'Updated RFQ',
      entityType: 'rfq',
      entityId: rfq.id,
      req,
    });

    res.json(rfq);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/rfqs/:id
router.delete('/:id', auth, authorize('admin', 'procurement_officer'), async (req, res) => {
  try {
    await db('rfqs').where({ id: req.params.id }).del();
    res.json({ message: 'RFQ deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/rfqs/:id/compare
router.get('/:id/compare', auth, async (req, res) => {
  try {
    const rfq = await db('rfqs').where({ id: req.params.id }).first();
    if (!rfq) return res.status(404).json({ message: 'RFQ not found' });

    const items = await db('rfq_items').where({ rfq_id: rfq.id });

    const quotations = await db('quotations')
      .where('quotations.rfq_id', rfq.id)
      .where('quotations.status', 'submitted')
      .join('vendors', 'quotations.vendor_id', 'vendors.id')
      .select(
        'quotations.id',
        'quotations.quotation_number',
        'quotations.total_amount',
        'quotations.delivery_days',
        'quotations.notes',
        'quotations.status',
        'quotations.validity_date',
        'quotations.payment_terms',
        'vendors.name as vendor_name',
        'vendors.rating as vendor_rating',
        'vendors.email as vendor_email'
      );

    for (const q of quotations) {
      q.items = await db('quotation_items').where({ quotation_id: q.id });
    }

    // Sort by total amount ascending (best price first)
    quotations.sort((a, b) => Number(a.total_amount) - Number(b.total_amount));
    if (quotations.length > 0) quotations[0].is_lowest = true;

    res.json({ rfq, items, quotations });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;

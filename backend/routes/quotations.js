const express = require('express');
const router = express.Router();
const db = require('../db/knex');
const { auth, authorize } = require('../middleware/auth');
const { logActivity } = require('../middleware/logger');
const { generateQuotationNumber } = require('../utils/generateNumbers');

// GET /api/quotations
router.get('/', auth, async (req, res) => {
  try {
    const { rfq_id, vendor_id, status, page = 1, limit = 20 } = req.query;

    let query = db('quotations')
      .join('vendors', 'quotations.vendor_id', 'vendors.id')
      .join('rfqs', 'quotations.rfq_id', 'rfqs.id')
      .select(
        'quotations.id',
        'quotations.quotation_number',
        'quotations.rfq_id',
        'quotations.vendor_id',
        'quotations.total_amount',
        'quotations.delivery_days',
        'quotations.notes',
        'quotations.status',
        'quotations.validity_date',
        'quotations.payment_terms',
        'quotations.created_at',
        'quotations.updated_at',
        'vendors.name as vendor_name',
        'rfqs.title as rfq_title',
        'rfqs.rfq_number'
      )
      .orderBy('quotations.created_at', 'desc');

    if (rfq_id) query = query.where('quotations.rfq_id', rfq_id);
    if (vendor_id) query = query.where('quotations.vendor_id', vendor_id);
    if (status) query = query.where('quotations.status', status);

    if (req.user.role === 'vendor') {
      const vendor = await db('vendors').where({ email: req.user.email }).first();
      if (vendor) query = query.where('quotations.vendor_id', vendor.id);
    }

    // Count separately to avoid GROUP BY issues
    const countQuery = db('quotations');
    if (rfq_id) countQuery.where('rfq_id', rfq_id);
    if (vendor_id) countQuery.where('vendor_id', vendor_id);
    if (status) countQuery.where('status', status);
    const totalResult = await countQuery.count('id as c').first();

    const quotations = await query
      .limit(Number(limit))
      .offset((Number(page) - 1) * Number(limit));

    res.json({ quotations, total: Number(totalResult.c) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/quotations/:id
router.get('/:id', auth, async (req, res) => {
  try {
    const quotation = await db('quotations')
      .where('quotations.id', req.params.id)
      .join('vendors', 'quotations.vendor_id', 'vendors.id')
      .join('rfqs', 'quotations.rfq_id', 'rfqs.id')
      .select(
        'quotations.id',
        'quotations.quotation_number',
        'quotations.rfq_id',
        'quotations.vendor_id',
        'quotations.total_amount',
        'quotations.delivery_days',
        'quotations.notes',
        'quotations.status',
        'quotations.validity_date',
        'quotations.payment_terms',
        'quotations.created_at',
        'vendors.name as vendor_name',
        'vendors.email as vendor_email',
        'rfqs.title as rfq_title',
        'rfqs.rfq_number'
      )
      .first();

    if (!quotation) return res.status(404).json({ message: 'Quotation not found' });

    quotation.items = await db('quotation_items').where({ quotation_id: quotation.id });
    res.json(quotation);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/quotations
router.post('/', auth, async (req, res) => {
  try {
    const { rfq_id, vendor_id, delivery_days, notes, validity_date, payment_terms, items } = req.body;
    if (!rfq_id || !vendor_id) return res.status(400).json({ message: 'rfq_id and vendor_id are required' });

    const quotation_number = await generateQuotationNumber();

    const parsedItems = items || [];
    let total_amount = 0;
    parsedItems.forEach((item) => {
      const base = Number(item.quantity) * Number(item.unit_price);
      const tax = base * (Number(item.tax_percent) / 100);
      item.total_price = base + tax;
      total_amount += item.total_price;
    });

    const [quotation] = await db('quotations').insert({
      quotation_number, rfq_id, vendor_id,
      total_amount, delivery_days, notes,
      validity_date, payment_terms,
      status: 'submitted',
    }).returning('*');

    if (parsedItems.length > 0) {
      await db('quotation_items').insert(
        parsedItems.map((i) => ({ ...i, quotation_id: quotation.id }))
      );
    }

    // Update rfq_vendors status
    await db('rfq_vendors').where({ rfq_id, vendor_id }).update({ status: 'submitted' });

    // Notify procurement officer
    const rfq = await db('rfqs').where({ id: rfq_id }).first();
    if (rfq?.created_by) {
      await db('notifications').insert({
        user_id: rfq.created_by,
        title: 'New Quotation Received',
        message: `A vendor has submitted quotation ${quotation_number} for ${rfq.title}`,
        type: 'info',
        link: `/rfqs/${rfq_id}`,
      });
      const io = req.app.get('io');
      if (io) io.to(`user-${rfq.created_by}`).emit('notification', { title: 'New Quotation', quotation_number });
    }

    await logActivity({
      userId: req.user.id,
      action: 'Submitted quotation',
      entityType: 'quotation',
      entityId: quotation.id,
      metadata: { quotation_number },
      req,
    });

    res.status(201).json(quotation);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/quotations/:id
router.put('/:id', auth, async (req, res) => {
  try {
    const { delivery_days, notes, validity_date, payment_terms, status, items } = req.body;

    if (items) {
      await db('quotation_items').where({ quotation_id: req.params.id }).del();
      let total_amount = 0;
      items.forEach((item) => {
        const base = Number(item.quantity) * Number(item.unit_price);
        item.total_price = base + base * (Number(item.tax_percent) / 100);
        total_amount += item.total_price;
      });
      await db('quotation_items').insert(
        items.map((i) => ({ ...i, quotation_id: req.params.id }))
      );
      await db('quotations').where({ id: req.params.id }).update({
        total_amount, delivery_days, notes, validity_date, payment_terms, status,
      });
    } else {
      await db('quotations').where({ id: req.params.id }).update({
        delivery_days, notes, validity_date, payment_terms, status,
      });
    }

    const quotation = await db('quotations').where({ id: req.params.id }).first();
    res.json(quotation);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/quotations/:id/shortlist
router.put('/:id/shortlist', auth, authorize('admin', 'procurement_officer'), async (req, res) => {
  try {
    const quotation = await db('quotations').where({ id: req.params.id }).first();
    if (!quotation) return res.status(404).json({ message: 'Not found' });

    await db('quotations').where({ id: req.params.id }).update({ status: 'shortlisted' });

    const manager = await db('users').where({ role: 'manager', is_active: true }).first();
    if (manager) {
      const [approval] = await db('approvals').insert({
        quotation_id: quotation.id,
        approver_id: manager.id,
        requested_by: req.user.id,
        status: 'pending',
        level: 1,
      }).returning('*');

      await db('notifications').insert({
        user_id: manager.id,
        title: 'Approval Required',
        message: `Quotation ${quotation.quotation_number} requires your approval.`,
        type: 'warning',
        link: `/approvals/${approval.id}`,
      });

      const io = req.app.get('io');
      if (io) io.to(`user-${manager.id}`).emit('notification', {
        title: 'Approval Required',
        message: quotation.quotation_number,
      });
    }

    res.json({ message: 'Quotation shortlisted and sent for approval' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;

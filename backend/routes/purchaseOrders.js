const express = require('express');
const router = express.Router();
const db = require('../db/knex');
const { auth, authorize } = require('../middleware/auth');
const { logActivity } = require('../middleware/logger');
const { generatePONumber } = require('../utils/generateNumbers');

// GET /api/purchase-orders
router.get('/', auth, async (req, res) => {
  try {
    const { status, vendor_id, page = 1, limit = 20 } = req.query;

    let query = db('purchase_orders')
      .join('vendors', 'purchase_orders.vendor_id', 'vendors.id')
      .join('rfqs', 'purchase_orders.rfq_id', 'rfqs.id')
      .leftJoin('users', 'purchase_orders.created_by', 'users.id')
      .select(
        'purchase_orders.id',
        'purchase_orders.po_number',
        'purchase_orders.quotation_id',
        'purchase_orders.vendor_id',
        'purchase_orders.rfq_id',
        'purchase_orders.subtotal',
        'purchase_orders.tax_amount',
        'purchase_orders.total_amount',
        'purchase_orders.status',
        'purchase_orders.expected_delivery',
        'purchase_orders.delivery_address',
        'purchase_orders.terms_conditions',
        'purchase_orders.created_at',
        'vendors.name as vendor_name',
        'rfqs.title as rfq_title',
        'rfqs.rfq_number',
        'users.name as created_by_name'
      )
      .orderBy('purchase_orders.created_at', 'desc');

    if (status) query = query.where('purchase_orders.status', status);
    if (vendor_id) query = query.where('purchase_orders.vendor_id', vendor_id);

    // Count separately
    let countQ = db('purchase_orders');
    if (status) countQ = countQ.where('status', status);
    if (vendor_id) countQ = countQ.where('vendor_id', vendor_id);
    const totalResult = await countQ.count('id as c').first();

    const pos = await query
      .limit(Number(limit))
      .offset((Number(page) - 1) * Number(limit));

    res.json({ purchase_orders: pos, total: Number(totalResult.c) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/purchase-orders/:id
router.get('/:id', auth, async (req, res) => {
  try {
    const po = await db('purchase_orders')
      .where('purchase_orders.id', req.params.id)
      .join('vendors', 'purchase_orders.vendor_id', 'vendors.id')
      .join('rfqs', 'purchase_orders.rfq_id', 'rfqs.id')
      .select(
        'purchase_orders.id',
        'purchase_orders.po_number',
        'purchase_orders.quotation_id',
        'purchase_orders.vendor_id',
        'purchase_orders.rfq_id',
        'purchase_orders.subtotal',
        'purchase_orders.tax_amount',
        'purchase_orders.total_amount',
        'purchase_orders.status',
        'purchase_orders.expected_delivery',
        'purchase_orders.delivery_address',
        'purchase_orders.terms_conditions',
        'purchase_orders.created_at',
        'vendors.name',
        'vendors.email',
        'vendors.phone',
        'vendors.gst_number',
        'vendors.address',
        'vendors.city',
        'vendors.state',
        'rfqs.title as rfq_title',
        'rfqs.rfq_number'
      )
      .first();

    if (!po) return res.status(404).json({ message: 'Purchase Order not found' });

    if (po.quotation_id) {
      po.items = await db('quotation_items').where({ quotation_id: po.quotation_id });
    } else {
      po.items = [];
    }

    res.json(po);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/purchase-orders
router.post('/', auth, authorize('admin', 'procurement_officer'), async (req, res) => {
  try {
    const { quotation_id, expected_delivery, terms_conditions, delivery_address } = req.body;
    if (!quotation_id) return res.status(400).json({ message: 'quotation_id is required' });

    const quotation = await db('quotations')
      .where({ id: quotation_id, status: 'approved' })
      .first();
    if (!quotation) {
      return res.status(400).json({ message: 'Quotation not found or not yet approved' });
    }

    // Check if PO already exists
    const existing = await db('purchase_orders').where({ quotation_id }).first();
    if (existing) {
      return res.status(409).json({
        message: 'A Purchase Order already exists for this quotation',
        po: existing,
      });
    }

    const items = await db('quotation_items').where({ quotation_id });
    const subtotal = items.reduce(
      (s, i) => s + Number(i.quantity) * Number(i.unit_price), 0
    );
    const tax_amount = Number(quotation.total_amount) - subtotal;
    const po_number = await generatePONumber();

    const [po] = await db('purchase_orders').insert({
      po_number,
      quotation_id,
      vendor_id: quotation.vendor_id,
      rfq_id: quotation.rfq_id,
      subtotal,
      tax_amount,
      total_amount: quotation.total_amount,
      expected_delivery: expected_delivery || null,
      terms_conditions: terms_conditions || null,
      delivery_address: delivery_address || null,
      status: 'draft',
      created_by: req.user.id,
    }).returning('*');

    // Increment vendor order count
    await db('vendors').where({ id: quotation.vendor_id }).increment('total_orders', 1);

    await logActivity({
      userId: req.user.id,
      action: 'Created PO',
      entityType: 'purchase_order',
      entityId: po.id,
      metadata: { po_number },
      req,
    });

    res.status(201).json(po);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/purchase-orders/:id/status
router.put('/:id/status', auth, authorize('admin', 'procurement_officer'), async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['draft', 'sent', 'acknowledged', 'delivered', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const [po] = await db('purchase_orders')
      .where({ id: req.params.id })
      .update({ status })
      .returning('*');

    if (!po) return res.status(404).json({ message: 'Purchase Order not found' });

    await logActivity({
      userId: req.user.id,
      action: `Updated PO status to ${status}`,
      entityType: 'purchase_order',
      entityId: po.id,
      req,
    });

    res.json(po);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;

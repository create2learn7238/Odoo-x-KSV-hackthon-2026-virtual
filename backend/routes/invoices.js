const express = require('express');
const router = express.Router();
const db = require('../db/knex');
const { auth, authorize } = require('../middleware/auth');
const { logActivity } = require('../middleware/logger');
const { generateInvoiceNumber } = require('../utils/generateNumbers');
const { generateInvoicePDF } = require('../utils/pdfGenerator');
const { sendEmail, invoiceEmailTemplate } = require('../utils/email');

// GET /api/invoices
router.get('/', auth, async (req, res) => {
  try {
    const { status, vendor_id, page = 1, limit = 20 } = req.query;

    let query = db('invoices')
      .join('vendors', 'invoices.vendor_id', 'vendors.id')
      .join('purchase_orders', 'invoices.purchase_order_id', 'purchase_orders.id')
      .leftJoin('users', 'invoices.created_by', 'users.id')
      .select(
        'invoices.id',
        'invoices.invoice_number',
        'invoices.purchase_order_id',
        'invoices.vendor_id',
        'invoices.subtotal',
        'invoices.tax_amount',
        'invoices.total_amount',
        'invoices.invoice_date',
        'invoices.due_date',
        'invoices.status',
        'invoices.payment_terms',
        'invoices.notes',
        'invoices.created_at',
        'vendors.name as vendor_name',
        'purchase_orders.po_number',
        'users.name as created_by_name'
      )
      .orderBy('invoices.created_at', 'desc');

    if (status) query = query.where('invoices.status', status);
    if (vendor_id) query = query.where('invoices.vendor_id', vendor_id);

    // Count separately
    let countQ = db('invoices');
    if (status) countQ = countQ.where('status', status);
    if (vendor_id) countQ = countQ.where('vendor_id', vendor_id);
    const totalResult = await countQ.count('id as c').first();

    const invoices = await query
      .limit(Number(limit))
      .offset((Number(page) - 1) * Number(limit));

    res.json({ invoices, total: Number(totalResult.c) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/invoices/:id
router.get('/:id', auth, async (req, res) => {
  try {
    const invoice = await db('invoices')
      .where('invoices.id', req.params.id)
      .join('vendors', 'invoices.vendor_id', 'vendors.id')
      .join('purchase_orders', 'invoices.purchase_order_id', 'purchase_orders.id')
      .select(
        'invoices.id',
        'invoices.invoice_number',
        'invoices.purchase_order_id',
        'invoices.vendor_id',
        'invoices.subtotal',
        'invoices.tax_amount',
        'invoices.total_amount',
        'invoices.invoice_date',
        'invoices.due_date',
        'invoices.status',
        'invoices.payment_terms',
        'invoices.notes',
        'invoices.created_at',
        'vendors.name',
        'vendors.email',
        'vendors.phone',
        'vendors.gst_number',
        'vendors.address',
        'vendors.city',
        'vendors.state',
        'purchase_orders.po_number',
        'purchase_orders.quotation_id'
      )
      .first();

    if (!invoice) return res.status(404).json({ message: 'Invoice not found' });

    if (invoice.quotation_id) {
      invoice.items = await db('quotation_items').where({ quotation_id: invoice.quotation_id });
    } else {
      invoice.items = [];
    }

    res.json(invoice);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/invoices
router.post('/', auth, authorize('admin', 'procurement_officer'), async (req, res) => {
  try {
    const { purchase_order_id, invoice_date, due_date, notes, payment_terms } = req.body;
    if (!purchase_order_id) return res.status(400).json({ message: 'purchase_order_id is required' });

    const po = await db('purchase_orders').where({ id: purchase_order_id }).first();
    if (!po) return res.status(404).json({ message: 'Purchase Order not found' });

    const existing = await db('invoices').where({ purchase_order_id }).first();
    if (existing) {
      return res.status(409).json({ message: 'Invoice already exists for this PO', invoice: existing });
    }

    const invoice_number = await generateInvoiceNumber();

    const [invoice] = await db('invoices').insert({
      invoice_number,
      purchase_order_id,
      vendor_id: po.vendor_id,
      subtotal: po.subtotal,
      tax_amount: po.tax_amount,
      total_amount: po.total_amount,
      invoice_date: invoice_date || new Date(),
      due_date: due_date || new Date(Date.now() + 30 * 86400000),
      notes: notes || null,
      payment_terms: payment_terms || 'net30',
      status: 'draft',
      created_by: req.user.id,
    }).returning('*');

    await logActivity({
      userId: req.user.id,
      action: 'Generated invoice',
      entityType: 'invoice',
      entityId: invoice.id,
      metadata: { invoice_number },
      req,
    });

    res.status(201).json(invoice);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/invoices/:id/status
router.put('/:id/status', auth, async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['draft', 'sent', 'paid', 'overdue', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const [invoice] = await db('invoices')
      .where({ id: req.params.id })
      .update({ status })
      .returning('*');

    if (!invoice) return res.status(404).json({ message: 'Invoice not found' });

    res.json(invoice);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/invoices/:id/pdf
router.get('/:id/pdf', auth, async (req, res) => {
  try {
    const invoice = await db('invoices').where({ id: req.params.id }).first();
    if (!invoice) return res.status(404).json({ message: 'Invoice not found' });

    const vendor = await db('vendors').where({ id: invoice.vendor_id }).first();
    const po = await db('purchase_orders').where({ id: invoice.purchase_order_id }).first();

    let items = [];
    if (po?.quotation_id) {
      items = await db('quotation_items').where({ quotation_id: po.quotation_id });
    }

    const pdfBuffer = await generateInvoicePDF(invoice, vendor, items, po);

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${invoice.invoice_number}.pdf"`,
      'Content-Length': pdfBuffer.length,
    });
    res.send(pdfBuffer);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/invoices/:id/send-email
router.post('/:id/send-email', auth, authorize('admin', 'procurement_officer'), async (req, res) => {
  try {
    const invoice = await db('invoices').where({ id: req.params.id }).first();
    if (!invoice) return res.status(404).json({ message: 'Invoice not found' });

    const vendor = await db('vendors').where({ id: invoice.vendor_id }).first();
    const po = await db('purchase_orders').where({ id: invoice.purchase_order_id }).first();

    let items = [];
    if (po?.quotation_id) {
      items = await db('quotation_items').where({ quotation_id: po.quotation_id });
    }

    const pdfBuffer = await generateInvoicePDF(invoice, vendor, items, po);

    await sendEmail({
      to: vendor.email,
      subject: `Invoice ${invoice.invoice_number} from VendorBridge`,
      html: invoiceEmailTemplate(invoice, vendor),
      attachments: [{
        filename: `${invoice.invoice_number}.pdf`,
        content: pdfBuffer,
        contentType: 'application/pdf',
      }],
    });

    await db('invoices').where({ id: invoice.id }).update({ status: 'sent' });

    await logActivity({
      userId: req.user.id,
      action: 'Sent invoice via email',
      entityType: 'invoice',
      entityId: invoice.id,
      req,
    });

    res.json({ message: 'Invoice sent successfully via email' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;

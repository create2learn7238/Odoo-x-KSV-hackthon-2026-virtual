const express = require('express');
const router = express.Router();
const db = require('../db/knex');
const { auth, authorize } = require('../middleware/auth');

// GET /api/reports/dashboard-stats
router.get('/dashboard-stats', auth, async (req, res) => {
  try {
    const [
      totalVendors,
      activeVendors,
      totalRFQs,
      openRFQs,
      totalQuotations,
      pendingApprovals,
      totalPOs,
      totalInvoices,
    ] = await Promise.all([
      db('vendors').count('id as c').first(),
      db('vendors').where({ status: 'active' }).count('id as c').first(),
      db('rfqs').count('id as c').first(),
      db('rfqs').where({ status: 'open' }).count('id as c').first(),
      db('quotations').count('id as c').first(),
      db('approvals').where({ status: 'pending' }).count('id as c').first(),
      db('purchase_orders').count('id as c').first(),
      db('invoices').count('id as c').first(),
    ]);

    // Recent POs
    const recentPOs = await db('purchase_orders')
      .join('vendors', 'purchase_orders.vendor_id', 'vendors.id')
      .select(
        'purchase_orders.id',
        'purchase_orders.po_number',
        'purchase_orders.total_amount',
        'purchase_orders.status',
        'purchase_orders.created_at',
        'vendors.name as vendor_name'
      )
      .orderBy('purchase_orders.created_at', 'desc')
      .limit(5);

    // Recent Invoices
    const recentInvoices = await db('invoices')
      .join('vendors', 'invoices.vendor_id', 'vendors.id')
      .select(
        'invoices.id',
        'invoices.invoice_number',
        'invoices.total_amount',
        'invoices.status',
        'invoices.created_at',
        'vendors.name as vendor_name'
      )
      .orderBy('invoices.created_at', 'desc')
      .limit(5);

    // Monthly spending (last 6 months)
    let monthlySpending = [];
    try {
      monthlySpending = await db('invoices')
        .select(
          db.raw("TO_CHAR(created_at, 'Mon YYYY') as month"),
          db.raw('SUM(total_amount) as total'),
          db.raw("DATE_TRUNC('month', created_at) as period")
        )
        .where('created_at', '>', db.raw("NOW() - INTERVAL '6 months'"))
        .groupBy(
          db.raw("TO_CHAR(created_at, 'Mon YYYY')"),
          db.raw("DATE_TRUNC('month', created_at)")
        )
        .orderBy('period');
    } catch (e) {
      monthlySpending = [];
    }

    // Vendor performance
    const vendorPerformance = await db('vendors')
      .select('name', 'rating', 'total_orders', 'category', 'status')
      .where({ status: 'active' })
      .orderBy('total_orders', 'desc')
      .limit(10);

    // Category spending
    let categorySpending = [];
    try {
      categorySpending = await db('vendors')
        .join('purchase_orders', 'purchase_orders.vendor_id', 'vendors.id')
        .select(
          'vendors.category',
          db.raw('SUM(purchase_orders.total_amount) as total')
        )
        .groupBy('vendors.category')
        .orderBy('total', 'desc')
        .limit(8);
    } catch (e) {
      categorySpending = [];
    }

    res.json({
      stats: {
        total_vendors: Number(totalVendors.c),
        active_vendors: Number(activeVendors.c),
        total_rfqs: Number(totalRFQs.c),
        open_rfqs: Number(openRFQs.c),
        total_quotations: Number(totalQuotations.c),
        pending_approvals: Number(pendingApprovals.c),
        total_purchase_orders: Number(totalPOs.c),
        total_invoices: Number(totalInvoices.c),
      },
      recent_purchase_orders: recentPOs,
      recent_invoices: recentInvoices,
      monthly_spending: monthlySpending,
      vendor_performance: vendorPerformance,
      category_spending: categorySpending,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/reports/vendor-performance
router.get('/vendor-performance', auth, async (req, res) => {
  try {
    const vendors = await db('vendors')
      .select(
        'vendors.id',
        'vendors.name',
        'vendors.category',
        'vendors.rating',
        'vendors.status',
        'vendors.total_orders'
      )
      .orderBy('vendors.total_orders', 'desc');

    // Get PO count and spend per vendor separately
    const result = await Promise.all(
      vendors.map(async (v) => {
        const poData = await db('purchase_orders')
          .where({ vendor_id: v.id })
          .select(
            db.raw('COUNT(id) as po_count'),
            db.raw('COALESCE(SUM(total_amount), 0) as total_spend')
          )
          .first();

        const qData = await db('quotations')
          .where({ vendor_id: v.id })
          .count('id as quotation_count')
          .first();

        return {
          ...v,
          po_count: Number(poData.po_count),
          total_spend: Number(poData.total_spend),
          quotation_count: Number(qData.quotation_count),
        };
      })
    );

    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/reports/spending-summary
router.get('/spending-summary', auth, async (req, res) => {
  try {
    const { from, to } = req.query;

    let query = db('invoices').select(
      db.raw("DATE_TRUNC('month', created_at) as period"),
      db.raw('SUM(total_amount) as total'),
      db.raw('SUM(tax_amount) as total_tax'),
      db.raw('COUNT(*) as count')
    ).groupBy(db.raw("DATE_TRUNC('month', created_at)")).orderBy('period');

    if (from) query = query.where('created_at', '>=', from);
    if (to) query = query.where('created_at', '<=', to);

    const data = await query;
    const grandTotal = data.reduce((s, r) => s + Number(r.total), 0);

    res.json({ data, grand_total: grandTotal });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/reports/export
router.get('/export', auth, authorize('admin', 'manager'), async (req, res) => {
  try {
    const { type } = req.query;
    let data = [];

    if (type === 'vendors') data = await db('vendors').orderBy('created_at', 'desc');
    else if (type === 'rfqs') data = await db('rfqs').orderBy('created_at', 'desc');
    else if (type === 'purchase_orders') data = await db('purchase_orders').orderBy('created_at', 'desc');
    else if (type === 'invoices') data = await db('invoices').orderBy('created_at', 'desc');
    else return res.status(400).json({ message: 'Invalid export type' });

    if (data.length === 0) {
      return res.json({ message: 'No data to export', data: [] });
    }

    const headers = Object.keys(data[0]);
    const csv = [
      headers.join(','),
      ...data.map((row) =>
        headers.map((h) => `"${String(row[h] ?? '').replace(/"/g, '""')}"`).join(',')
      ),
    ].join('\n');

    res.set({
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="${type}-export.csv"`,
    });
    res.send(csv);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;

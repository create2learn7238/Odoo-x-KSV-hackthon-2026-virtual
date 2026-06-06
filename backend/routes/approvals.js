const express = require('express');
const router = express.Router();
const db = require('../db/knex');
const { auth, authorize } = require('../middleware/auth');
const { logActivity } = require('../middleware/logger');

// GET /api/approvals
router.get('/', auth, async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;

    let query = db('approvals')
      .join('quotations', 'approvals.quotation_id', 'quotations.id')
      .join('vendors', 'quotations.vendor_id', 'vendors.id')
      .join('rfqs', 'quotations.rfq_id', 'rfqs.id')
      .leftJoin('users as approver', 'approvals.approver_id', 'approver.id')
      .leftJoin('users as requester', 'approvals.requested_by', 'requester.id')
      .select(
        'approvals.id',
        'approvals.quotation_id',
        'approvals.approver_id',
        'approvals.requested_by',
        'approvals.status',
        'approvals.remarks',
        'approvals.level',
        'approvals.actioned_at',
        'approvals.created_at',
        'quotations.quotation_number',
        'quotations.total_amount',
        'vendors.name as vendor_name',
        'rfqs.title as rfq_title',
        'rfqs.rfq_number',
        'approver.name as approver_name',
        'requester.name as requester_name'
      )
      .orderBy('approvals.created_at', 'desc');

    if (req.user.role === 'manager') {
      query = query.where('approvals.approver_id', req.user.id);
    }
    if (status) query = query.where('approvals.status', status);

    // Count separately
    let countQ = db('approvals');
    if (req.user.role === 'manager') countQ = countQ.where('approver_id', req.user.id);
    if (status) countQ = countQ.where('status', status);
    const totalResult = await countQ.count('id as c').first();

    const approvals = await query
      .limit(Number(limit))
      .offset((Number(page) - 1) * Number(limit));

    res.json({ approvals, total: Number(totalResult.c) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/approvals/:id
router.get('/:id', auth, async (req, res) => {
  try {
    const approval = await db('approvals')
      .where('approvals.id', req.params.id)
      .join('quotations', 'approvals.quotation_id', 'quotations.id')
      .join('vendors', 'quotations.vendor_id', 'vendors.id')
      .join('rfqs', 'quotations.rfq_id', 'rfqs.id')
      .leftJoin('users as approver', 'approvals.approver_id', 'approver.id')
      .leftJoin('users as requester', 'approvals.requested_by', 'requester.id')
      .select(
        'approvals.id',
        'approvals.quotation_id',
        'approvals.approver_id',
        'approvals.requested_by',
        'approvals.status',
        'approvals.remarks',
        'approvals.level',
        'approvals.actioned_at',
        'approvals.created_at',
        'quotations.quotation_number',
        'quotations.total_amount',
        'quotations.rfq_id',
        'vendors.name as vendor_name',
        'rfqs.title as rfq_title',
        'rfqs.rfq_number',
        'approver.name as approver_name',
        'requester.name as requester_name'
      )
      .first();

    if (!approval) return res.status(404).json({ message: 'Approval not found' });

    approval.items = await db('quotation_items').where({ quotation_id: approval.quotation_id });

    res.json(approval);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/approvals/:id/action
router.put('/:id/action', auth, authorize('manager', 'admin'), async (req, res) => {
  try {
    const { action, remarks } = req.body;
    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ message: 'Invalid action. Use approve or reject.' });
    }

    const approval = await db('approvals').where({ id: req.params.id }).first();
    if (!approval) return res.status(404).json({ message: 'Approval not found' });
    if (approval.status !== 'pending') {
      return res.status(400).json({ message: 'This approval has already been actioned' });
    }

    const newStatus = action === 'approve' ? 'approved' : 'rejected';

    await db('approvals').where({ id: req.params.id }).update({
      status: newStatus,
      remarks: remarks || null,
      actioned_at: new Date(),
    });

    // Update quotation status
    await db('quotations').where({ id: approval.quotation_id }).update({
      status: newStatus,
    });

    // Notify requester
    if (approval.requested_by) {
      await db('notifications').insert({
        user_id: approval.requested_by,
        title: `Quotation ${newStatus.charAt(0).toUpperCase() + newStatus.slice(1)}`,
        message: `Your approval request has been ${newStatus}.${remarks ? ' Remarks: ' + remarks : ''}`,
        type: action === 'approve' ? 'success' : 'error',
        link: `/approvals/${approval.id}`,
      });

      const io = req.app.get('io');
      if (io) {
        io.to(`user-${approval.requested_by}`).emit('notification', {
          title: `Quotation ${newStatus}`,
          remarks,
        });
      }
    }

    await logActivity({
      userId: req.user.id,
      action: `${action}d approval`,
      entityType: 'approval',
      entityId: approval.id,
      metadata: { remarks },
      req,
    });

    res.json({ message: `Approval ${newStatus} successfully` });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;

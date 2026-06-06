import React from 'react';
import { Chip } from '@mui/material';

const statusConfig = {
  // General
  active: { color: 'success', label: 'Active' },
  inactive: { color: 'default', label: 'Inactive' },
  pending: { color: 'warning', label: 'Pending' },
  draft: { color: 'default', label: 'Draft' },
  cancelled: { color: 'error', label: 'Cancelled' },
  // RFQ
  open: { color: 'primary', label: 'Open' },
  closed: { color: 'default', label: 'Closed' },
  // Quotation
  submitted: { color: 'info', label: 'Submitted' },
  shortlisted: { color: 'warning', label: 'Shortlisted' },
  approved: { color: 'success', label: 'Approved' },
  rejected: { color: 'error', label: 'Rejected' },
  // PO
  sent: { color: 'info', label: 'Sent' },
  acknowledged: { color: 'primary', label: 'Acknowledged' },
  delivered: { color: 'success', label: 'Delivered' },
  // Invoice
  paid: { color: 'success', label: 'Paid' },
  overdue: { color: 'error', label: 'Overdue' },
  // Vendor
  blacklisted: { color: 'error', label: 'Blacklisted' },
};

export default function StatusChip({ status, size = 'small' }) {
  const cfg = statusConfig[status] || { color: 'default', label: status };
  return <Chip label={cfg.label} color={cfg.color} size={size} sx={{ fontWeight: 600, fontSize: 11 }} />;
}

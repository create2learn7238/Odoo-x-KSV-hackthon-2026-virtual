import React, { useState, useEffect } from 'react';
import { Box, Button, TextField, MenuItem } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import StatusChip from '../../components/StatusChip';
import { format } from 'date-fns';

export default function ApprovalList() {
  const navigate = useNavigate();
  const [approvals, setApprovals] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(20);

  useEffect(() => { fetchApprovals(); }, [status, page, rowsPerPage]);

  const fetchApprovals = async () => {
    setLoading(true);
    try {
      const res = await api.get('/approvals', { params: { status, page: page + 1, limit: rowsPerPage } });
      setApprovals(res.data.approvals); setTotal(res.data.total);
    } finally { setLoading(false); }
  };

  const columns = [
    { id: 'quotation_number', label: 'Quotation No.', render: v => <span style={{ fontWeight: 600, color: '#1565C0' }}>{v}</span> },
    { id: 'rfq_number', label: 'RFQ No.' },
    { id: 'rfq_title', label: 'RFQ' },
    { id: 'vendor_name', label: 'Vendor' },
    { id: 'total_amount', label: 'Amount', render: v => `₹${Number(v).toLocaleString('en-IN')}` },
    { id: 'approver_name', label: 'Approver' },
    { id: 'requester_name', label: 'Requested By' },
    { id: 'status', label: 'Status', render: v => <StatusChip status={v} /> },
    { id: 'created_at', label: 'Date', render: v => format(new Date(v), 'dd MMM yyyy') },
  ];

  return (
    <Box className="page-container">
      <PageHeader
        title="Approval Workflow"
        subtitle={`${total} approval requests`}
        breadcrumbs={[{ label: 'Dashboard', path: '/dashboard' }, { label: 'Approvals' }]}
      />
      <Box sx={{ mb: 3 }}>
        <TextField select size="small" value={status} onChange={e => { setStatus(e.target.value); setPage(0); }} sx={{ minWidth: 160 }} label="Status">
          <MenuItem value="">All</MenuItem>
          {['pending', 'approved', 'rejected'].map(s => <MenuItem key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</MenuItem>)}
        </TextField>
      </Box>
      <DataTable columns={columns} rows={approvals} loading={loading} page={page} rowsPerPage={rowsPerPage} totalCount={total}
        onPageChange={(_, p) => setPage(p)} onRowsPerPageChange={e => { setRowsPerPage(+e.target.value); setPage(0); }}
        onRowClick={row => navigate(`/approvals/${row.id}`)} />
    </Box>
  );
}

import React, { useState, useEffect } from 'react';
import { Box, Button, TextField, MenuItem } from '@mui/material';
import { Add } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import StatusChip from '../../components/StatusChip';
import { format } from 'date-fns';

export default function PurchaseOrderList() {
  const navigate = useNavigate();
  const [pos, setPOs] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(20);

  useEffect(() => { fetchPOs(); }, [status, page, rowsPerPage]);

  const fetchPOs = async () => {
    setLoading(true);
    try {
      const res = await api.get('/purchase-orders', { params: { status, page: page + 1, limit: rowsPerPage } });
      setPOs(res.data.purchase_orders); setTotal(res.data.total);
    } finally { setLoading(false); }
  };

  const columns = [
    { id: 'po_number', label: 'PO Number', render: v => <span style={{ fontWeight: 600, color: '#1565C0' }}>{v}</span> },
    { id: 'rfq_number', label: 'RFQ No.' },
    { id: 'rfq_title', label: 'RFQ' },
    { id: 'vendor_name', label: 'Vendor' },
    { id: 'total_amount', label: 'Total Amount', render: v => `₹${Number(v).toLocaleString('en-IN')}` },
    { id: 'expected_delivery', label: 'Expected Delivery', render: v => v ? format(new Date(v), 'dd MMM yyyy') : '—' },
    { id: 'status', label: 'Status', render: v => <StatusChip status={v} /> },
    { id: 'created_at', label: 'Created', render: v => format(new Date(v), 'dd MMM yyyy') },
  ];

  return (
    <Box className="page-container">
      <PageHeader
        title="Purchase Orders"
        subtitle={`${total} purchase orders`}
        breadcrumbs={[{ label: 'Dashboard', path: '/dashboard' }, { label: 'Purchase Orders' }]}
      />
      <Box sx={{ mb: 3 }}>
        <TextField select size="small" value={status} onChange={e => { setStatus(e.target.value); setPage(0); }} sx={{ minWidth: 160 }} label="Status">
          <MenuItem value="">All</MenuItem>
          {['draft', 'sent', 'acknowledged', 'delivered', 'cancelled'].map(s => <MenuItem key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</MenuItem>)}
        </TextField>
      </Box>
      <DataTable columns={columns} rows={pos} loading={loading} page={page} rowsPerPage={rowsPerPage} totalCount={total}
        onPageChange={(_, p) => setPage(p)} onRowsPerPageChange={e => { setRowsPerPage(+e.target.value); setPage(0); }}
        onRowClick={row => navigate(`/purchase-orders/${row.id}`)} />
    </Box>
  );
}

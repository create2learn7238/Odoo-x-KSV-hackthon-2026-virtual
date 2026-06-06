import React, { useState, useEffect } from 'react';
import { Box, TextField, MenuItem } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import StatusChip from '../../components/StatusChip';
import { format } from 'date-fns';

export default function InvoiceList() {
  const navigate = useNavigate();
  const [invoices, setInvoices] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(20);

  useEffect(() => { fetchInvoices(); }, [status, page, rowsPerPage]);

  const fetchInvoices = async () => {
    setLoading(true);
    try {
      const res = await api.get('/invoices', { params: { status, page: page + 1, limit: rowsPerPage } });
      setInvoices(res.data.invoices); setTotal(res.data.total);
    } finally { setLoading(false); }
  };

  const columns = [
    { id: 'invoice_number', label: 'Invoice No.', render: v => <span style={{ fontWeight: 600, color: '#1565C0' }}>{v}</span> },
    { id: 'po_number', label: 'PO Number' },
    { id: 'vendor_name', label: 'Vendor' },
    { id: 'invoice_date', label: 'Invoice Date', render: v => v ? format(new Date(v), 'dd MMM yyyy') : '—' },
    { id: 'due_date', label: 'Due Date', render: v => v ? format(new Date(v), 'dd MMM yyyy') : '—' },
    { id: 'total_amount', label: 'Total', render: v => <span style={{ fontWeight: 600 }}>₹{Number(v).toLocaleString('en-IN')}</span> },
    { id: 'status', label: 'Status', render: v => <StatusChip status={v} /> },
    { id: 'created_by_name', label: 'Created By' },
  ];

  return (
    <Box className="page-container">
      <PageHeader
        title="Invoices"
        subtitle={`${total} invoices`}
        breadcrumbs={[{ label: 'Dashboard', path: '/dashboard' }, { label: 'Invoices' }]}
      />
      <Box sx={{ mb: 3 }}>
        <TextField select size="small" value={status} onChange={e => { setStatus(e.target.value); setPage(0); }} sx={{ minWidth: 160 }} label="Status">
          <MenuItem value="">All</MenuItem>
          {['draft', 'sent', 'paid', 'overdue', 'cancelled'].map(s => <MenuItem key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</MenuItem>)}
        </TextField>
      </Box>
      <DataTable columns={columns} rows={invoices} loading={loading} page={page} rowsPerPage={rowsPerPage} totalCount={total}
        onPageChange={(_, p) => setPage(p)} onRowsPerPageChange={e => { setRowsPerPage(+e.target.value); setPage(0); }}
        onRowClick={row => navigate(`/invoices/${row.id}`)} />
    </Box>
  );
}

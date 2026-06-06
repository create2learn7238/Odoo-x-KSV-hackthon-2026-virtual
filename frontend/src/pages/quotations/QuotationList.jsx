import React, { useState, useEffect } from 'react';
import { Box, Button, TextField, MenuItem, InputAdornment } from '@mui/material';
import { Add, Search } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import StatusChip from '../../components/StatusChip';
import { useAuth } from '../../context/AuthContext';
import { format } from 'date-fns';

export default function QuotationList() {
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const [quotations, setQuotations] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(20);

  useEffect(() => { fetchQuotations(); }, [status, page, rowsPerPage]);

  const fetchQuotations = async () => {
    setLoading(true);
    try {
      const res = await api.get('/quotations', { params: { status, page: page + 1, limit: rowsPerPage } });
      setQuotations(res.data.quotations); setTotal(res.data.total);
    } finally { setLoading(false); }
  };

  const columns = [
    { id: 'quotation_number', label: 'Quotation No.', render: v => <span style={{ fontWeight: 600, color: '#1565C0' }}>{v}</span> },
    { id: 'rfq_number', label: 'RFQ No.' },
    { id: 'rfq_title', label: 'RFQ Title' },
    { id: 'vendor_name', label: 'Vendor', render: v => <span style={{ fontWeight: 500 }}>{v}</span> },
    { id: 'total_amount', label: 'Total Amount', render: v => `₹${Number(v).toLocaleString('en-IN')}` },
    { id: 'delivery_days', label: 'Delivery (days)' },
    { id: 'payment_terms', label: 'Payment Terms' },
    { id: 'status', label: 'Status', render: v => <StatusChip status={v} /> },
    { id: 'created_at', label: 'Submitted', render: v => format(new Date(v), 'dd MMM yyyy') },
  ];

  return (
    <Box className="page-container">
      <PageHeader
        title="Quotations"
        subtitle={`${total} quotations total`}
        breadcrumbs={[{ label: 'Dashboard', path: '/dashboard' }, { label: 'Quotations' }]}
        actions={hasRole('vendor') && (
          <Button variant="contained" startIcon={<Add />} onClick={() => navigate('/quotations/new')}>Submit Quotation</Button>
        )}
      />
      <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
        <TextField select size="small" value={status} onChange={e => { setStatus(e.target.value); setPage(0); }} sx={{ minWidth: 160 }} label="Status">
          <MenuItem value="">All</MenuItem>
          {['draft', 'submitted', 'shortlisted', 'approved', 'rejected'].map(s => <MenuItem key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</MenuItem>)}
        </TextField>
      </Box>
      <DataTable columns={columns} rows={quotations} loading={loading} page={page} rowsPerPage={rowsPerPage} totalCount={total}
        onPageChange={(_, p) => setPage(p)} onRowsPerPageChange={e => { setRowsPerPage(+e.target.value); setPage(0); }}
        onRowClick={row => navigate(`/quotations/${row.id}`)} />
    </Box>
  );
}

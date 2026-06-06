import React, { useState, useEffect } from 'react';
import { Box, Button, TextField, MenuItem, InputAdornment, Chip } from '@mui/material';
import { Add, Search } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import StatusChip from '../../components/StatusChip';
import { useAuth } from '../../context/AuthContext';
import { format } from 'date-fns';

export default function RFQList() {
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const [rfqs, setRFQs] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(20);

  useEffect(() => { fetchRFQs(); }, [search, status, page, rowsPerPage]);

  const fetchRFQs = async () => {
    setLoading(true);
    try {
      const res = await api.get('/rfqs', { params: { search, status, page: page + 1, limit: rowsPerPage } });
      setRFQs(res.data.rfqs); setTotal(res.data.total);
    } finally { setLoading(false); }
  };

  const columns = [
    { id: 'rfq_number', label: 'RFQ No.', render: v => <span style={{ fontWeight: 600, color: '#1565C0' }}>{v}</span> },
    { id: 'title', label: 'Title', render: v => <span style={{ fontWeight: 500 }}>{v}</span> },
    { id: 'department', label: 'Department' },
    { id: 'vendor_count', label: 'Vendors', render: v => <Chip label={v} size="small" /> },
    { id: 'quotation_count', label: 'Quotations', render: v => <Chip label={v} size="small" color={v > 0 ? 'primary' : 'default'} /> },
    { id: 'deadline', label: 'Deadline', render: v => v ? format(new Date(v), 'dd MMM yyyy') : '—' },
    { id: 'status', label: 'Status', render: v => <StatusChip status={v} /> },
    { id: 'created_at', label: 'Created', render: v => format(new Date(v), 'dd MMM yyyy') },
  ];

  return (
    <Box className="page-container">
      <PageHeader
        title="RFQ Management"
        subtitle={`${total} requests for quotation`}
        breadcrumbs={[{ label: 'Dashboard', path: '/dashboard' }, { label: 'RFQs' }]}
        actions={hasRole('admin', 'procurement_officer') && (
          <Button variant="contained" startIcon={<Add />} onClick={() => navigate('/rfqs/new')}>Create RFQ</Button>
        )}
      />
      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <TextField size="small" placeholder="Search RFQs..." value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} sx={{ flex: 1, minWidth: 220 }}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><Search sx={{ fontSize: 18 }} /></InputAdornment> } }} />
        <TextField select size="small" value={status} onChange={e => { setStatus(e.target.value); setPage(0); }} sx={{ minWidth: 140 }} label="Status">
          <MenuItem value="">All</MenuItem>
          {['draft', 'open', 'closed', 'cancelled'].map(s => <MenuItem key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</MenuItem>)}
        </TextField>
      </Box>
      <DataTable columns={columns} rows={rfqs} loading={loading} page={page} rowsPerPage={rowsPerPage} totalCount={total}
        onPageChange={(_, p) => setPage(p)} onRowsPerPageChange={e => { setRowsPerPage(+e.target.value); setPage(0); }}
        onRowClick={row => navigate(`/rfqs/${row.id}`)} />
    </Box>
  );
}

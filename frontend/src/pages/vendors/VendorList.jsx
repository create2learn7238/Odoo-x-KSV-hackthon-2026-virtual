import React, { useState, useEffect } from 'react';
import { Box, Button, TextField, MenuItem, InputAdornment, Rating, Avatar } from '@mui/material';
import { Add, Search, Business } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import StatusChip from '../../components/StatusChip';
import { useAuth } from '../../context/AuthContext';

export default function VendorList() {
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const [vendors, setVendors] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(20);

  useEffect(() => {
    fetchVendors();
  }, [search, status, page, rowsPerPage]);

  const fetchVendors = async () => {
    setLoading(true);
    try {
      const res = await api.get('/vendors', { params: { search, status, page: page + 1, limit: rowsPerPage } });
      setVendors(res.data.vendors);
      setTotal(res.data.total);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { id: 'name', label: 'Vendor', render: (v, row) => (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Avatar sx={{ bgcolor: 'primary.light', width: 32, height: 32, fontSize: 13 }}>{v?.charAt(0)}</Avatar>
        <Box><div style={{ fontWeight: 600, fontSize: 13 }}>{v}</div><div style={{ fontSize: 12, color: '#888' }}>{row.company_name}</div></Box>
      </Box>
    )},
    { id: 'category', label: 'Category' },
    { id: 'email', label: 'Email' },
    { id: 'phone', label: 'Phone' },
    { id: 'gst_number', label: 'GST Number' },
    { id: 'city', label: 'City', render: (v, row) => `${v || ''}${row.state ? ', ' + row.state : ''}` },
    { id: 'rating', label: 'Rating', render: (v) => <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}><Rating value={Number(v)} precision={0.5} readOnly size="small" /><span style={{ fontSize: 12 }}>{v}</span></Box> },
    { id: 'status', label: 'Status', render: (v) => <StatusChip status={v} /> },
  ];

  return (
    <Box className="page-container">
      <PageHeader
        title="Vendor Management"
        subtitle={`${total} vendors registered`}
        breadcrumbs={[{ label: 'Dashboard', path: '/dashboard' }, { label: 'Vendors' }]}
        actions={hasRole('admin', 'procurement_officer') && (
          <Button variant="contained" startIcon={<Add />} onClick={() => navigate('/vendors/new')}>Add Vendor</Button>
        )}
      />

      {/* Filters */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <TextField size="small" placeholder="Search vendors..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} sx={{ flex: 1, minWidth: 220 }}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><Search sx={{ fontSize: 18 }} /></InputAdornment> } }} />
        <TextField select size="small" value={status} onChange={(e) => { setStatus(e.target.value); setPage(0); }} sx={{ minWidth: 160 }} label="Status">
          <MenuItem value="">All Status</MenuItem>
          {['active', 'inactive', 'pending', 'blacklisted'].map(s => <MenuItem key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</MenuItem>)}
        </TextField>
      </Box>

      <DataTable columns={columns} rows={vendors} loading={loading} page={page} rowsPerPage={rowsPerPage} totalCount={total}
        onPageChange={(_, p) => setPage(p)} onRowsPerPageChange={(e) => { setRowsPerPage(+e.target.value); setPage(0); }}
        onRowClick={(row) => navigate(`/vendors/${row.id}`)} />
    </Box>
  );
}

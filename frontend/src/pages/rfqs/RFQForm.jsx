import React, { useState, useEffect } from 'react';
import { Box, Button, TextField, Grid, Card, CardContent, Typography, Divider, IconButton, Autocomplete, Chip, MenuItem } from '@mui/material';
import { Add, Delete } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import PageHeader from '../../components/PageHeader';
import toast from 'react-hot-toast';

export default function RFQForm() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [vendors, setVendors] = useState([]);
  const [selectedVendors, setSelectedVendors] = useState([]);
  const [form, setForm] = useState({ title: '', description: '', deadline: '', department: '', notes: '' });
  const [items, setItems] = useState([{ name: '', description: '', quantity: 1, unit: 'units', specifications: '' }]);

  useEffect(() => {
    api.get('/vendors', { params: { limit: 100, status: 'active' } }).then(r => setVendors(r.data.vendors));
  }, []);

  const set = k => e => setForm({ ...form, [k]: e.target.value });

  const addItem = () => setItems([...items, { name: '', description: '', quantity: 1, unit: 'units', specifications: '' }]);
  const removeItem = i => setItems(items.filter((_, idx) => idx !== i));
  const setItem = (i, k) => e => setItems(items.map((item, idx) => idx === i ? { ...item, [k]: e.target.value } : item));

  const handleSubmit = async e => {
    e.preventDefault();
    if (items.some(i => !i.name)) return toast.error('All items must have a name');
    setLoading(true);
    try {
      const data = new FormData();
      Object.entries(form).forEach(([k, v]) => v && data.append(k, v));
      data.append('items', JSON.stringify(items));
      data.append('vendor_ids', JSON.stringify(selectedVendors.map(v => v.id)));
      const res = await api.post('/rfqs', data);
      toast.success('RFQ created successfully!');
      navigate(`/rfqs/${res.data.id}`);
    } catch { toast.error('Failed to create RFQ'); } finally { setLoading(false); }
  };

  return (
    <Box className="page-container">
      <PageHeader title="Create RFQ" breadcrumbs={[{ label: 'Dashboard', path: '/dashboard' }, { label: 'RFQs', path: '/rfqs' }, { label: 'New' }]} />
      <form onSubmit={handleSubmit}>
        <Grid container spacing={3}>
          <Grid item xs={12} lg={8}>
            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="subtitle1" fontWeight={600} mb={2}>RFQ Details</Typography>
                <Grid container spacing={2}>
                  <Grid item xs={12}><TextField fullWidth label="RFQ Title *" value={form.title} onChange={set('title')} required /></Grid>
                  <Grid item xs={12}><TextField fullWidth label="Description" value={form.description} onChange={set('description')} multiline rows={3} /></Grid>
                  <Grid item xs={12} sm={6}><TextField fullWidth label="Department" value={form.department} onChange={set('department')} /></Grid>
                  <Grid item xs={12} sm={6}><TextField fullWidth label="Deadline" type="datetime-local" value={form.deadline} onChange={set('deadline')} InputLabelProps={{ shrink: true }} /></Grid>
                  <Grid item xs={12}><TextField fullWidth label="Notes / Special Requirements" value={form.notes} onChange={set('notes')} multiline rows={2} /></Grid>
                </Grid>
              </CardContent>
            </Card>

            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="subtitle1" fontWeight={600}>Items / Products</Typography>
                  <Button size="small" startIcon={<Add />} onClick={addItem}>Add Item</Button>
                </Box>
                {items.map((item, i) => (
                  <Box key={i} sx={{ p: 2, mb: 2, border: '1px solid #e8ecf0', borderRadius: 2, position: 'relative' }}>
                    <Typography variant="caption" color="text.secondary" fontWeight={600}>ITEM {i + 1}</Typography>
                    {items.length > 1 && (
                      <IconButton size="small" sx={{ position: 'absolute', right: 8, top: 8 }} onClick={() => removeItem(i)}><Delete fontSize="small" color="error" /></IconButton>
                    )}
                    <Grid container spacing={2} mt={0.5}>
                      <Grid item xs={12} sm={6}><TextField fullWidth size="small" label="Item Name *" value={item.name} onChange={setItem(i, 'name')} required /></Grid>
                      <Grid item xs={6} sm={3}><TextField fullWidth size="small" label="Quantity" type="number" value={item.quantity} onChange={setItem(i, 'quantity')} inputProps={{ min: 1 }} /></Grid>
                      <Grid item xs={6} sm={3}><TextField fullWidth size="small" label="Unit" value={item.unit} onChange={setItem(i, 'unit')} /></Grid>
                      <Grid item xs={12}><TextField fullWidth size="small" label="Specifications" value={item.specifications} onChange={setItem(i, 'specifications')} /></Grid>
                    </Grid>
                  </Box>
                ))}
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} lg={4}>
            <Card>
              <CardContent>
                <Typography variant="subtitle1" fontWeight={600} mb={2}>Assign Vendors</Typography>
                <Autocomplete multiple options={vendors} getOptionLabel={o => o.name} value={selectedVendors}
                  onChange={(_, v) => setSelectedVendors(v)}
                  renderInput={params => <TextField {...params} label="Select Vendors" placeholder="Search..." size="small" />} />
                <Typography variant="caption" color="text.secondary" mt={1} display="block">Vendors will receive an email invitation to submit quotations.</Typography>
              </CardContent>
            </Card>

            <Box sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              <Button type="submit" variant="contained" size="large" disabled={loading} fullWidth>{loading ? 'Creating...' : 'Create RFQ'}</Button>
              <Button variant="outlined" onClick={() => navigate('/rfqs')} fullWidth>Cancel</Button>
            </Box>
          </Grid>
        </Grid>
      </form>
    </Box>
  );
}

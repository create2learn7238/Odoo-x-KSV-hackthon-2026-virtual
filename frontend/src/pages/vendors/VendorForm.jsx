import React, { useState, useEffect } from 'react';
import { Box, Button, TextField, Grid, Card, CardContent, Typography, MenuItem, Divider } from '@mui/material';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../../services/api';
import PageHeader from '../../components/PageHeader';
import toast from 'react-hot-toast';

const CATEGORIES = ['IT Hardware', 'IT Software', 'Office Supplies', 'Furniture', 'Logistics', 'Maintenance', 'Catering', 'Security', 'Marketing', 'Other'];
const STATUSES = ['active', 'inactive', 'pending', 'blacklisted'];

export default function VendorForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', company_name: '', gst_number: '', pan_number: '', category: '', address: '', city: '', state: '', pincode: '', country: 'India', website: '', contact_person: '', status: 'active' });

  useEffect(() => {
    if (isEdit) {
      api.get(`/vendors/${id}`).then((res) => setForm(res.data));
    }
  }, [id]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isEdit) {
        await api.put(`/vendors/${id}`, form);
        toast.success('Vendor updated!');
      } else {
        const res = await api.post('/vendors', form);
        toast.success('Vendor created!');
        navigate(`/vendors/${res.data.id}`);
        return;
      }
      navigate(`/vendors/${id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error saving vendor');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box className="page-container">
      <PageHeader
        title={isEdit ? 'Edit Vendor' : 'Add New Vendor'}
        breadcrumbs={[{ label: 'Dashboard', path: '/dashboard' }, { label: 'Vendors', path: '/vendors' }, { label: isEdit ? 'Edit' : 'New' }]}
      />
      <form onSubmit={handleSubmit}>
        <Card>
          <CardContent>
            <Typography variant="subtitle1" fontWeight={600} mb={2}>Basic Information</Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}><TextField fullWidth label="Vendor Name *" value={form.name} onChange={set('name')} required /></Grid>
              <Grid item xs={12} sm={6}><TextField fullWidth label="Company Name" value={form.company_name} onChange={set('company_name')} /></Grid>
              <Grid item xs={12} sm={6}><TextField fullWidth label="Email *" type="email" value={form.email} onChange={set('email')} required /></Grid>
              <Grid item xs={12} sm={6}><TextField fullWidth label="Phone" value={form.phone} onChange={set('phone')} /></Grid>
              <Grid item xs={12} sm={6}><TextField fullWidth label="Contact Person" value={form.contact_person} onChange={set('contact_person')} /></Grid>
              <Grid item xs={12} sm={6}><TextField fullWidth label="Website" value={form.website} onChange={set('website')} /></Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth select label="Category" value={form.category} onChange={set('category')}>
                  {CATEGORIES.map(c => <MenuItem key={c} value={c}>{c}</MenuItem>)}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth select label="Status" value={form.status} onChange={set('status')}>
                  {STATUSES.map(s => <MenuItem key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</MenuItem>)}
                </TextField>
              </Grid>
            </Grid>

            <Divider sx={{ my: 3 }} />
            <Typography variant="subtitle1" fontWeight={600} mb={2}>Tax & Legal Details</Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}><TextField fullWidth label="GST Number" value={form.gst_number} onChange={set('gst_number')} /></Grid>
              <Grid item xs={12} sm={6}><TextField fullWidth label="PAN Number" value={form.pan_number} onChange={set('pan_number')} /></Grid>
            </Grid>

            <Divider sx={{ my: 3 }} />
            <Typography variant="subtitle1" fontWeight={600} mb={2}>Address</Typography>
            <Grid container spacing={2}>
              <Grid item xs={12}><TextField fullWidth label="Address" value={form.address} onChange={set('address')} multiline rows={2} /></Grid>
              <Grid item xs={12} sm={4}><TextField fullWidth label="City" value={form.city} onChange={set('city')} /></Grid>
              <Grid item xs={12} sm={4}><TextField fullWidth label="State" value={form.state} onChange={set('state')} /></Grid>
              <Grid item xs={12} sm={4}><TextField fullWidth label="Pincode" value={form.pincode} onChange={set('pincode')} /></Grid>
              <Grid item xs={12} sm={6}><TextField fullWidth label="Country" value={form.country} onChange={set('country')} /></Grid>
            </Grid>
          </CardContent>
        </Card>

        <Box sx={{ mt: 3, display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
          <Button variant="outlined" onClick={() => navigate(-1)}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={loading}>{loading ? 'Saving...' : isEdit ? 'Update Vendor' : 'Create Vendor'}</Button>
        </Box>
      </form>
    </Box>
  );
}

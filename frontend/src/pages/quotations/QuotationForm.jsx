import React, { useState, useEffect } from 'react';
import { Box, Button, TextField, Grid, Card, CardContent, Typography, MenuItem, IconButton, Divider } from '@mui/material';
import { Add, Delete } from '@mui/icons-material';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../../services/api';
import PageHeader from '../../components/PageHeader';
import toast from 'react-hot-toast';

export default function QuotationForm() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rfqId = searchParams.get('rfq_id');
  const [loading, setLoading] = useState(false);
  const [rfqs, setRFQs] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [rfqItems, setRfqItems] = useState([]);
  const [form, setForm] = useState({ rfq_id: rfqId || '', vendor_id: '', delivery_days: '', notes: '', validity_date: '', payment_terms: 'net30' });
  const [items, setItems] = useState([{ name: '', quantity: 1, unit_price: 0, tax_percent: 18, total_price: 0 }]);

  useEffect(() => {
    api.get('/rfqs', { params: { status: 'open', limit: 100 } }).then(r => setRFQs(r.data.rfqs));
    api.get('/vendors', { params: { status: 'active', limit: 100 } }).then(r => setVendors(r.data.vendors));
  }, []);

  useEffect(() => {
    if (form.rfq_id) {
      api.get(`/rfqs/${form.rfq_id}`).then(r => {
        setRfqItems(r.data.items || []);
        setItems((r.data.items || []).map(i => ({ name: i.name, quantity: i.quantity, unit_price: 0, tax_percent: 18, total_price: 0 })));
      });
    }
  }, [form.rfq_id]);

  const set = k => e => setForm({ ...form, [k]: e.target.value });

  const calcTotal = (qty, price, tax) => {
    const base = qty * price;
    return base + base * (tax / 100);
  };

  const setItem = (i, k) => e => {
    const updated = items.map((item, idx) => {
      if (idx !== i) return item;
      const newItem = { ...item, [k]: e.target.value };
      newItem.total_price = calcTotal(newItem.quantity, newItem.unit_price, newItem.tax_percent);
      return newItem;
    });
    setItems(updated);
  };

  const grandTotal = items.reduce((s, i) => s + Number(i.total_price), 0);

  const handleSubmit = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/quotations', { ...form, items });
      toast.success('Quotation submitted!');
      navigate('/quotations');
    } catch { toast.error('Failed to submit quotation'); } finally { setLoading(false); }
  };

  return (
    <Box className="page-container">
      <PageHeader title="Submit Quotation" breadcrumbs={[{ label: 'Dashboard', path: '/dashboard' }, { label: 'Quotations', path: '/quotations' }, { label: 'New' }]} />
      <form onSubmit={handleSubmit}>
        <Grid container spacing={3}>
          <Grid item xs={12} lg={8}>
            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="subtitle1" fontWeight={600} mb={2}>Quotation Details</Typography>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <TextField fullWidth select label="RFQ *" value={form.rfq_id} onChange={set('rfq_id')} required>
                      {rfqs.map(r => <MenuItem key={r.id} value={r.id}>{r.rfq_number} — {r.title}</MenuItem>)}
                    </TextField>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField fullWidth select label="Vendor *" value={form.vendor_id} onChange={set('vendor_id')} required>
                      {vendors.map(v => <MenuItem key={v.id} value={v.id}>{v.name}</MenuItem>)}
                    </TextField>
                  </Grid>
                  <Grid item xs={12} sm={6}><TextField fullWidth label="Delivery Days" type="number" value={form.delivery_days} onChange={set('delivery_days')} inputProps={{ min: 1 }} /></Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField fullWidth select label="Payment Terms" value={form.payment_terms} onChange={set('payment_terms')}>
                      {[['immediate', 'Immediate'], ['net15', 'Net 15'], ['net30', 'Net 30'], ['net60', 'Net 60'], ['advance', 'Advance']].map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}
                    </TextField>
                  </Grid>
                  <Grid item xs={12} sm={6}><TextField fullWidth label="Valid Until" type="date" value={form.validity_date} onChange={set('validity_date')} InputLabelProps={{ shrink: true }} /></Grid>
                  <Grid item xs={12}><TextField fullWidth label="Notes / Terms" value={form.notes} onChange={set('notes')} multiline rows={3} /></Grid>
                </Grid>
              </CardContent>
            </Card>

            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                  <Typography variant="subtitle1" fontWeight={600}>Pricing Items</Typography>
                  <Button size="small" startIcon={<Add />} onClick={() => setItems([...items, { name: '', quantity: 1, unit_price: 0, tax_percent: 18, total_price: 0 }])}>Add Item</Button>
                </Box>
                {items.map((item, i) => (
                  <Box key={i} sx={{ p: 2, mb: 2, border: '1px solid #e8ecf0', borderRadius: 2 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
                      <Typography variant="caption" fontWeight={600}>ITEM {i + 1}</Typography>
                      {items.length > 1 && <IconButton size="small" onClick={() => setItems(items.filter((_, idx) => idx !== i))}><Delete fontSize="small" color="error" /></IconButton>}
                    </Box>
                    <Grid container spacing={1.5}>
                      <Grid item xs={12} sm={6}><TextField fullWidth size="small" label="Item Name *" value={item.name} onChange={setItem(i, 'name')} required /></Grid>
                      <Grid item xs={4} sm={2}><TextField fullWidth size="small" label="Qty" type="number" value={item.quantity} onChange={setItem(i, 'quantity')} inputProps={{ min: 1 }} /></Grid>
                      <Grid item xs={4} sm={2}><TextField fullWidth size="small" label="Unit Price (₹)" type="number" value={item.unit_price} onChange={setItem(i, 'unit_price')} inputProps={{ min: 0 }} /></Grid>
                      <Grid item xs={4} sm={2}><TextField fullWidth size="small" label="Tax %" type="number" value={item.tax_percent} onChange={setItem(i, 'tax_percent')} /></Grid>
                      <Grid item xs={12}><Typography variant="body2" color="primary.main" fontWeight={600}>Total: ₹{Number(item.total_price).toLocaleString('en-IN')}</Typography></Grid>
                    </Grid>
                  </Box>
                ))}
                <Divider sx={{ my: 2 }} />
                <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <Typography variant="h6" fontWeight={700}>Grand Total: ₹{grandTotal.toLocaleString('en-IN')}</Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} lg={4}>
            <Card sx={{ position: 'sticky', top: 80 }}>
              <CardContent>
                <Typography variant="subtitle1" fontWeight={600} mb={2}>Summary</Typography>
                <Box sx={{ py: 1 }}><Typography variant="body2" color="text.secondary">Grand Total</Typography><Typography variant="h5" fontWeight={700} color="primary.main">₹{grandTotal.toLocaleString('en-IN')}</Typography></Box>
                <Divider sx={{ my: 2 }} />
                <Button type="submit" variant="contained" fullWidth size="large" disabled={loading}>{loading ? 'Submitting...' : 'Submit Quotation'}</Button>
                <Button variant="outlined" fullWidth sx={{ mt: 1.5 }} onClick={() => navigate(-1)}>Cancel</Button>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </form>
    </Box>
  );
}

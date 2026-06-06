import React, { useEffect, useState } from 'react';
import {
  Box, Card, CardContent, Grid, Typography, Button,
  Table, TableHead, TableRow, TableCell, TableBody, Divider, Alert
} from '@mui/material';
import { Receipt, CheckCircle } from '@mui/icons-material';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import PageHeader from '../../components/PageHeader';
import StatusChip from '../../components/StatusChip';
import { useAuth } from '../../context/AuthContext';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

export default function PurchaseOrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const [po, setPO] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get(`/purchase-orders/${id}`)
      .then(r => setPO(r.data))
      .catch(() => toast.error('Failed to load purchase order'))
      .finally(() => setLoading(false));
  }, [id]);

  const generateInvoice = async () => {
    setGenerating(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      const due = new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0];
      const res = await api.post('/invoices', {
        purchase_order_id: id,
        invoice_date: today,
        due_date: due,
      });
      toast.success('Invoice generated successfully!');
      navigate(`/invoices/${res.data.id}`);
    } catch (err) {
      if (err.response?.status === 409) {
        toast('Invoice already exists for this PO', { icon: 'ℹ️' });
        navigate('/invoices');
      } else {
        toast.error('Failed to generate invoice');
      }
    } finally {
      setGenerating(false);
    }
  };

  if (loading) return null;
  if (!po) return <Box className="page-container"><Alert severity="error">Purchase Order not found.</Alert></Box>;

  return (
    <Box className="page-container">
      <PageHeader
        title={po.po_number}
        subtitle={`Purchase Order · ${po.rfq_title}`}
        breadcrumbs={[
          { label: 'Dashboard', path: '/dashboard' },
          { label: 'Purchase Orders', path: '/purchase-orders' },
          { label: po.po_number },
        ]}
        actions={
          hasRole('admin', 'procurement_officer') && (
            <Button
              variant="contained" startIcon={<Receipt />}
              disabled={generating} onClick={generateInvoice}
            >
              {generating ? 'Generating...' : 'Generate Invoice'}
            </Button>
          )
        }
      />

      <Grid container spacing={3}>
        {/* Info Card */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="subtitle1" fontWeight={600} mb={2}>PO Details</Typography>
              {[
                ['Status', <StatusChip status={po.status} />],
                ['PO Number', po.po_number],
                ['RFQ', po.rfq_number],
                ['Vendor', po.name],
                ['Email', po.email],
                ['Phone', po.phone],
                ['GST No.', po.gst_number],
                ['Expected Delivery', po.expected_delivery ? format(new Date(po.expected_delivery), 'dd MMM yyyy') : '—'],
                ['Created', format(new Date(po.created_at), 'dd MMM yyyy')],
              ].map(([label, value]) => (
                <Box key={label} sx={{ display: 'flex', justifyContent: 'space-between', py: 1, borderBottom: '1px solid #f5f5f5', flexWrap: 'wrap', gap: 1 }}>
                  <Typography variant="body2" color="text.secondary">{label}</Typography>
                  <Typography variant="body2" fontWeight={500}>{value || '—'}</Typography>
                </Box>
              ))}
              {po.delivery_address && (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="caption" color="text.secondary">Delivery Address</Typography>
                  <Typography variant="body2">{po.delivery_address}</Typography>
                </Box>
              )}
              {po.terms_conditions && (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="caption" color="text.secondary">Terms & Conditions</Typography>
                  <Typography variant="body2">{po.terms_conditions}</Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Items & Totals */}
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Typography variant="subtitle1" fontWeight={600} mb={2}>Order Items</Typography>
              {po.items?.length === 0 ? (
                <Typography color="text.secondary">No items found for this PO.</Typography>
              ) : (
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ background: '#F5F7FA' }}>
                      {['#', 'Item', 'Qty', 'Unit Price', 'Tax %', 'Total'].map(h => (
                        <TableCell key={h} sx={{ fontWeight: 600 }}>{h}</TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {po.items?.map((item, i) => (
                      <TableRow key={i} sx={{ '&:nth-of-type(even)': { background: '#fafafa' } }}>
                        <TableCell>{i + 1}</TableCell>
                        <TableCell sx={{ fontWeight: 500 }}>{item.name}</TableCell>
                        <TableCell>{item.quantity}</TableCell>
                        <TableCell>₹{Number(item.unit_price).toLocaleString('en-IN')}</TableCell>
                        <TableCell>{item.tax_percent}%</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>₹{Number(item.total_price).toLocaleString('en-IN')}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
              <Divider sx={{ my: 2 }} />
              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 0.5 }}>
                <Typography variant="body2" color="text.secondary">
                  Subtotal: ₹{Number(po.subtotal).toLocaleString('en-IN')}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Tax: ₹{Number(po.tax_amount).toLocaleString('en-IN')}
                </Typography>
                <Divider sx={{ width: 200, my: 0.5 }} />
                <Typography variant="h5" fontWeight={800} color="primary.main">
                  Total: ₹{Number(po.total_amount).toLocaleString('en-IN')}
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

import React, { useEffect, useState } from 'react';
import { Box, Card, CardContent, Grid, Typography, Button, Table, TableHead, TableRow, TableCell, TableBody, Divider } from '@mui/material';
import { CheckCircle, CompareArrows } from '@mui/icons-material';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import PageHeader from '../../components/PageHeader';
import StatusChip from '../../components/StatusChip';
import { useAuth } from '../../context/AuthContext';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

export default function QuotationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const [q, setQ] = useState(null);
  const [shortlisting, setShortlisting] = useState(false);

  useEffect(() => { api.get(`/quotations/${id}`).then(r => setQ(r.data)); }, [id]);

  const handleShortlist = async () => {
    setShortlisting(true);
    try {
      await api.put(`/quotations/${id}/shortlist`);
      toast.success('Shortlisted & sent for approval!');
      navigate('/approvals');
    } catch { toast.error('Failed'); } finally { setShortlisting(false); }
  };

  if (!q) return null;
  const subtotal = q.items?.reduce((s, i) => s + Number(i.quantity) * Number(i.unit_price), 0) || 0;
  const tax = Number(q.total_amount) - subtotal;

  return (
    <Box className="page-container">
      <PageHeader
        title={q.quotation_number}
        subtitle={`For ${q.rfq_title}`}
        breadcrumbs={[{ label: 'Dashboard', path: '/dashboard' }, { label: 'Quotations', path: '/quotations' }, { label: q.quotation_number }]}
        actions={
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button variant="outlined" onClick={() => navigate(`/rfqs/${q.rfq_id}/compare`)} startIcon={<CompareArrows />}>Compare Quotes</Button>
            {hasRole('admin', 'procurement_officer') && q.status === 'submitted' && (
              <Button variant="contained" startIcon={<CheckCircle />} disabled={shortlisting} onClick={handleShortlist}>
                {shortlisting ? 'Shortlisting...' : 'Shortlist & Approve'}
              </Button>
            )}
          </Box>
        }
      />

      <Grid container spacing={3}>
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="subtitle1" fontWeight={600} mb={2}>Quotation Info</Typography>
              {[
                ['Status', <StatusChip status={q.status} />],
                ['Vendor', q.vendor_name],
                ['RFQ', q.rfq_number],
                ['Delivery Days', q.delivery_days],
                ['Payment Terms', q.payment_terms],
                ['Valid Until', q.validity_date ? format(new Date(q.validity_date), 'dd MMM yyyy') : '—'],
                ['Submitted', format(new Date(q.created_at), 'dd MMM yyyy')],
              ].map(([label, value]) => (
                <Box key={label} sx={{ display: 'flex', justifyContent: 'space-between', py: 1, borderBottom: '1px solid #f5f5f5' }}>
                  <Typography variant="body2" color="text.secondary">{label}</Typography>
                  <Typography variant="body2" fontWeight={500}>{value || '—'}</Typography>
                </Box>
              ))}
              {q.notes && <Box sx={{ mt: 2 }}><Typography variant="caption" color="text.secondary">Notes</Typography><Typography variant="body2">{q.notes}</Typography></Box>}
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Typography variant="subtitle1" fontWeight={600} mb={2}>Pricing Breakdown</Typography>
              <Table size="small">
                <TableHead><TableRow sx={{ background: '#F5F7FA' }}>
                  {['#', 'Item', 'Qty', 'Unit Price', 'Tax %', 'Total'].map(h => <TableCell key={h} sx={{ fontWeight: 600 }}>{h}</TableCell>)}
                </TableRow></TableHead>
                <TableBody>
                  {q.items?.map((item, i) => (
                    <TableRow key={i}>
                      <TableCell>{i + 1}</TableCell>
                      <TableCell fontWeight={500}>{item.name}</TableCell>
                      <TableCell>{item.quantity}</TableCell>
                      <TableCell>₹{Number(item.unit_price).toLocaleString('en-IN')}</TableCell>
                      <TableCell>{item.tax_percent}%</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>₹{Number(item.total_price).toLocaleString('en-IN')}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <Divider sx={{ my: 2 }} />
              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 0.5 }}>
                <Typography variant="body2" color="text.secondary">Subtotal: ₹{subtotal.toLocaleString('en-IN')}</Typography>
                <Typography variant="body2" color="text.secondary">Tax: ₹{tax.toLocaleString('en-IN')}</Typography>
                <Typography variant="h6" fontWeight={700} color="primary.main">Total: ₹{Number(q.total_amount).toLocaleString('en-IN')}</Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

import React, { useEffect, useState } from 'react';
import { Box, Card, CardContent, Typography, Button, Table, TableHead, TableRow, TableCell, TableBody, Chip, Avatar, Rating, Alert } from '@mui/material';
import { CheckCircle, Star } from '@mui/icons-material';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import PageHeader from '../../components/PageHeader';
import StatusChip from '../../components/StatusChip';
import toast from 'react-hot-toast';

export default function QuotationCompare() {
  const { id } = useParams(); // rfq id
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [shortlisting, setShortlisting] = useState(null);

  useEffect(() => { api.get(`/rfqs/${id}/compare`).then(r => setData(r.data)); }, [id]);

  const handleShortlist = async (quotationId) => {
    setShortlisting(quotationId);
    try {
      await api.put(`/quotations/${quotationId}/shortlist`);
      toast.success('Quotation shortlisted and sent for approval!');
      navigate(`/approvals`);
    } catch { toast.error('Failed to shortlist'); } finally { setShortlisting(null); }
  };

  if (!data) return null;
  const { rfq, quotations } = data;

  return (
    <Box className="page-container">
      <PageHeader
        title="Quotation Comparison"
        subtitle={`${rfq.rfq_number} - ${rfq.title}`}
        breadcrumbs={[{ label: 'Dashboard', path: '/dashboard' }, { label: 'RFQs', path: '/rfqs' }, { label: rfq.rfq_number, path: `/rfqs/${id}` }, { label: 'Compare' }]}
      />

      {quotations.length === 0 ? (
        <Alert severity="info">No submitted quotations available for comparison.</Alert>
      ) : (
        <>
          {quotations[0]?.is_lowest && <Alert severity="success" sx={{ mb: 2 }}>💡 Quotations sorted by price. Lowest price is highlighted.</Alert>}

          <Box sx={{ overflowX: 'auto' }}>
            <Table sx={{ minWidth: 900, '& td, & th': { verticalAlign: 'top' } }}>
              <TableHead>
                <TableRow sx={{ background: '#F5F7FA' }}>
                  <TableCell sx={{ fontWeight: 700, minWidth: 180 }}>Comparison Factor</TableCell>
                  {quotations.map(q => (
                    <TableCell key={q.id} sx={{ fontWeight: 700, minWidth: 220, background: q.is_lowest ? '#E3F2FD' : 'transparent', position: 'relative' }}>
                      {q.is_lowest && <Chip label="⭐ Best Price" size="small" color="primary" sx={{ position: 'absolute', top: 8, right: 8 }} />}
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: q.is_lowest ? 3 : 0 }}>
                        <Avatar sx={{ width: 32, height: 32, fontSize: 13 }}>{q.vendor_name?.charAt(0)}</Avatar>
                        <Box>
                          <Typography variant="body2" fontWeight={700}>{q.vendor_name}</Typography>
                          <Typography variant="caption" color="text.secondary">{q.quotation_number}</Typography>
                        </Box>
                      </Box>
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {[
                  { label: 'Total Amount', render: q => <Typography fontWeight={700} color={q.is_lowest ? 'success.main' : 'text.primary'} fontSize={16}>₹{Number(q.total_amount).toLocaleString('en-IN')}</Typography> },
                  { label: 'Delivery Days', render: q => <Chip label={`${q.delivery_days} days`} size="small" color={q.delivery_days <= 7 ? 'success' : q.delivery_days <= 14 ? 'warning' : 'default'} /> },
                  { label: 'Vendor Rating', render: q => <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}><Rating value={Number(q.vendor_rating)} precision={0.5} readOnly size="small" /><Typography variant="caption">{q.vendor_rating}</Typography></Box> },
                  { label: 'Payment Terms', render: q => q.payment_terms },
                  { label: 'Validity', render: q => q.validity_date ? new Date(q.validity_date).toLocaleDateString() : '—' },
                  { label: 'Status', render: q => <StatusChip status={q.status} /> },
                  { label: 'Notes', render: q => <Typography variant="caption" color="text.secondary">{q.notes || '—'}</Typography> },
                  { label: 'Action', render: q => (
                    <Button variant={q.is_lowest ? 'contained' : 'outlined'} size="small" startIcon={<CheckCircle />}
                      disabled={q.status !== 'submitted' || shortlisting === q.id}
                      onClick={() => handleShortlist(q.id)}>
                      {shortlisting === q.id ? 'Shortlisting...' : 'Shortlist & Approve'}
                    </Button>
                  )},
                ].map(({ label, render }) => (
                  <TableRow key={label} hover>
                    <TableCell sx={{ fontWeight: 600, color: '#555', fontSize: 13 }}>{label}</TableCell>
                    {quotations.map(q => (
                      <TableCell key={q.id} sx={{ background: q.is_lowest ? '#F0F7FF' : 'transparent' }}>{render(q)}</TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>

          {/* Item-level comparison */}
          <Box sx={{ mt: 4 }}>
            <Typography variant="h6" mb={2}>Item-Level Price Comparison</Typography>
            {quotations.map(q => (
              <Card key={q.id} sx={{ mb: 2, border: q.is_lowest ? '2px solid #1565C0' : 'none' }}>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Typography fontWeight={600}>{q.vendor_name} — {q.quotation_number}</Typography>
                    {q.is_lowest && <Chip label="Lowest Total Price" color="primary" size="small" icon={<Star />} />}
                  </Box>
                  <Table size="small">
                    <TableHead><TableRow><TableCell>Item</TableCell><TableCell>Qty</TableCell><TableCell>Unit Price</TableCell><TableCell>Tax</TableCell><TableCell>Total</TableCell></TableRow></TableHead>
                    <TableBody>
                      {q.items?.map((item, i) => (
                        <TableRow key={i}>
                          <TableCell>{item.name}</TableCell>
                          <TableCell>{item.quantity}</TableCell>
                          <TableCell>₹{Number(item.unit_price).toLocaleString('en-IN')}</TableCell>
                          <TableCell>{item.tax_percent}%</TableCell>
                          <TableCell fontWeight={600}>₹{Number(item.total_price).toLocaleString('en-IN')}</TableCell>
                        </TableRow>
                      ))}
                      <TableRow sx={{ background: '#F5F7FA' }}>
                        <TableCell colSpan={4} sx={{ fontWeight: 700 }}>Grand Total</TableCell>
                        <TableCell sx={{ fontWeight: 700, color: '#1565C0' }}>₹{Number(q.total_amount).toLocaleString('en-IN')}</TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            ))}
          </Box>
        </>
      )}
    </Box>
  );
}

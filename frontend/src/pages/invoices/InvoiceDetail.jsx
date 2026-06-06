import React, { useEffect, useState } from 'react';
import { Box, Card, CardContent, Grid, Typography, Button, Table, TableHead, TableRow, TableCell, TableBody, Divider, Alert } from '@mui/material';
import { Download, Print, Email, CheckCircle } from '@mui/icons-material';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import PageHeader from '../../components/PageHeader';
import StatusChip from '../../components/StatusChip';
import { useAuth } from '../../context/AuthContext';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

export default function InvoiceDetail() {
  const { id } = useParams();
  const { hasRole } = useAuth();
  const [invoice, setInvoice] = useState(null);
  const [sending, setSending] = useState(false);

  useEffect(() => { api.get(`/invoices/${id}`).then(r => setInvoice(r.data)); }, [id]);

  const downloadPDF = () => {
    window.open(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/invoices/${id}/pdf`, '_blank');
  };

  const printInvoice = () => {
    window.open(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/invoices/${id}/pdf`, '_blank');
  };

  const sendEmail = async () => {
    setSending(true);
    try {
      await api.post(`/invoices/${id}/send-email`);
      toast.success('Invoice sent via email!');
      api.get(`/invoices/${id}`).then(r => setInvoice(r.data));
    } catch { toast.error('Failed to send email'); } finally { setSending(false); }
  };

  const markPaid = async () => {
    await api.put(`/invoices/${id}/status`, { status: 'paid' });
    api.get(`/invoices/${id}`).then(r => setInvoice(r.data));
    toast.success('Marked as paid!');
  };

  if (!invoice) return null;

  return (
    <Box className="page-container">
      <PageHeader
        title={invoice.invoice_number}
        subtitle={`PO: ${invoice.po_number}`}
        breadcrumbs={[{ label: 'Dashboard', path: '/dashboard' }, { label: 'Invoices', path: '/invoices' }, { label: invoice.invoice_number }]}
        actions={
          <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
            <Button variant="outlined" startIcon={<Download />} onClick={downloadPDF}>Download PDF</Button>
            <Button variant="outlined" startIcon={<Print />} onClick={printInvoice}>Print</Button>
            {hasRole('admin', 'procurement_officer') && invoice.status !== 'paid' && (
              <>
                <Button variant="outlined" startIcon={<Email />} disabled={sending} onClick={sendEmail}>
                  {sending ? 'Sending...' : 'Send via Email'}
                </Button>
                <Button variant="contained" startIcon={<CheckCircle />} color="success" onClick={markPaid}>Mark as Paid</Button>
              </>
            )}
          </Box>
        }
      />

      {/* Invoice Preview */}
      <Card>
        <CardContent sx={{ p: 4 }}>
          {/* Header */}
          <Box sx={{ background: 'linear-gradient(135deg, #1565C0, #0D47A1)', borderRadius: 2, p: 3, mb: 4, color: 'white' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <Box>
                <Typography variant="h4" fontWeight={800}>VendorBridge</Typography>
                <Typography variant="body2" sx={{ opacity: 0.8 }}>Procurement & Vendor Management ERP</Typography>
              </Box>
              <Box sx={{ textAlign: 'right' }}>
                <Typography variant="h5" fontWeight={700}>INVOICE</Typography>
                <Typography variant="body2" sx={{ opacity: 0.9 }}>{invoice.invoice_number}</Typography>
                <Box sx={{ mt: 1 }}><StatusChip status={invoice.status} /></Box>
              </Box>
            </Box>
          </Box>

          <Grid container spacing={4} sx={{ mb: 4 }}>
            <Grid item xs={12} sm={6}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>BILLED TO</Typography>
              <Typography variant="h6" fontWeight={700} mt={0.5}>{invoice.name}</Typography>
              <Typography variant="body2" color="text.secondary">{invoice.email}</Typography>
              <Typography variant="body2" color="text.secondary">{invoice.phone}</Typography>
              {invoice.gst_number && <Typography variant="body2" color="text.secondary">GST: {invoice.gst_number}</Typography>}
              <Typography variant="body2" color="text.secondary">{[invoice.address, invoice.city, invoice.state].filter(Boolean).join(', ')}</Typography>
            </Grid>
            <Grid item xs={12} sm={6} sx={{ textAlign: { sm: 'right' } }}>
              <Box sx={{ mb: 1 }}>
                <Typography variant="caption" color="text.secondary">INVOICE DATE</Typography>
                <Typography variant="body1" fontWeight={600}>{invoice.invoice_date ? format(new Date(invoice.invoice_date), 'dd MMM yyyy') : '—'}</Typography>
              </Box>
              <Box sx={{ mb: 1 }}>
                <Typography variant="caption" color="text.secondary">DUE DATE</Typography>
                <Typography variant="body1" fontWeight={600}>{invoice.due_date ? format(new Date(invoice.due_date), 'dd MMM yyyy') : '—'}</Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">PO NUMBER</Typography>
                <Typography variant="body1" fontWeight={600}>{invoice.po_number}</Typography>
              </Box>
            </Grid>
          </Grid>

          <Table>
            <TableHead><TableRow sx={{ background: '#1565C0' }}>
              {['#', 'Description', 'Qty', 'Unit Price', 'Tax %', 'Total'].map(h => <TableCell key={h} sx={{ color: 'white', fontWeight: 700 }}>{h}</TableCell>)}
            </TableRow></TableHead>
            <TableBody>
              {invoice.items?.map((item, i) => (
                <TableRow key={i} sx={{ '&:nth-of-type(even)': { background: '#F5F7FA' } }}>
                  <TableCell>{i + 1}</TableCell>
                  <TableCell sx={{ fontWeight: 500 }}>{item.name}</TableCell>
                  <TableCell>{item.quantity}</TableCell>
                  <TableCell>₹{Number(item.unit_price).toLocaleString('en-IN')}</TableCell>
                  <TableCell>{item.tax_percent}%</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>₹{Number(item.total_price).toLocaleString('en-IN')}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <Divider sx={{ my: 3 }} />

          <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Box sx={{ minWidth: 280 }}>
              {[
                ['Subtotal', `₹${Number(invoice.subtotal).toLocaleString('en-IN')}`],
                ['Tax', `₹${Number(invoice.tax_amount).toLocaleString('en-IN')}`],
              ].map(([label, value]) => (
                <Box key={label} sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2" color="text.secondary">{label}</Typography>
                  <Typography variant="body2">{value}</Typography>
                </Box>
              ))}
              <Divider sx={{ my: 1 }} />
              <Box sx={{ display: 'flex', justifyContent: 'space-between', p: 1.5, background: '#1565C0', borderRadius: 1 }}>
                <Typography variant="h6" fontWeight={700} color="white">TOTAL</Typography>
                <Typography variant="h6" fontWeight={800} color="white">₹{Number(invoice.total_amount).toLocaleString('en-IN')}</Typography>
              </Box>
            </Box>
          </Box>

          {invoice.notes && (
            <Box sx={{ mt: 3, p: 2, background: '#F5F7FA', borderRadius: 2 }}>
              <Typography variant="caption" color="text.secondary">NOTES</Typography>
              <Typography variant="body2">{invoice.notes}</Typography>
            </Box>
          )}

          <Box sx={{ mt: 4, textAlign: 'center', color: '#999', fontSize: 12 }}>
            <Typography variant="caption">Generated by VendorBridge ERP — www.vendorbridge.com</Typography>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}

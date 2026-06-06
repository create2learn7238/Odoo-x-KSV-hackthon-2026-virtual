import React, { useEffect, useState } from 'react';
import { Box, Card, CardContent, Grid, Typography, Button, Divider, Table, TableHead, TableRow, TableCell, TableBody, List, ListItem, ListItemText, Avatar, Chip } from '@mui/material';
import { CompareArrows, Add, Edit } from '@mui/icons-material';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import PageHeader from '../../components/PageHeader';
import StatusChip from '../../components/StatusChip';
import { useAuth } from '../../context/AuthContext';
import { format } from 'date-fns';

export default function RFQDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const [rfq, setRFQ] = useState(null);

  useEffect(() => { api.get(`/rfqs/${id}`).then(r => setRFQ(r.data)); }, [id]);
  if (!rfq) return null;

  return (
    <Box className="page-container">
      <PageHeader
        title={rfq.title}
        subtitle={rfq.rfq_number}
        breadcrumbs={[{ label: 'Dashboard', path: '/dashboard' }, { label: 'RFQs', path: '/rfqs' }, { label: rfq.rfq_number }]}
        actions={
          <Box sx={{ display: 'flex', gap: 1.5 }}>
            {rfq.quotations?.length >= 2 && <Button variant="outlined" startIcon={<CompareArrows />} onClick={() => navigate(`/rfqs/${id}/compare`)}>Compare Quotations</Button>}
            {hasRole('admin', 'procurement_officer') && <Button variant="contained" startIcon={<Add />} onClick={() => navigate(`/quotations/new?rfq_id=${id}`)}>Add Quotation</Button>}
          </Box>
        }
      />

      <Grid container spacing={3}>
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="subtitle1" fontWeight={600} mb={2}>RFQ Information</Typography>
              {[
                ['Status', <StatusChip status={rfq.status} />],
                ['Department', rfq.department],
                ['Deadline', rfq.deadline ? format(new Date(rfq.deadline), 'dd MMM yyyy, HH:mm') : '—'],
                ['Vendors Invited', rfq.vendors?.length],
                ['Quotations Received', rfq.quotations?.length],
                ['Created', format(new Date(rfq.created_at), 'dd MMM yyyy')],
              ].map(([label, value]) => (
                <Box key={label} sx={{ display: 'flex', justifyContent: 'space-between', py: 1, borderBottom: '1px solid #f5f5f5' }}>
                  <Typography variant="body2" color="text.secondary">{label}</Typography>
                  <Typography variant="body2" fontWeight={500}>{value || '—'}</Typography>
                </Box>
              ))}
              {rfq.notes && <Box sx={{ mt: 2 }}><Typography variant="caption" color="text.secondary">Notes</Typography><Typography variant="body2">{rfq.notes}</Typography></Box>}
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={8}>
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="subtitle1" fontWeight={600} mb={2}>Items Required</Typography>
              <Table size="small">
                <TableHead><TableRow sx={{ background: '#F5F7FA' }}>
                  {['#', 'Item', 'Quantity', 'Unit', 'Specifications'].map(h => <TableCell key={h} sx={{ fontWeight: 600 }}>{h}</TableCell>)}
                </TableRow></TableHead>
                <TableBody>
                  {rfq.items?.map((item, i) => (
                    <TableRow key={item.id}>
                      <TableCell>{i + 1}</TableCell>
                      <TableCell><Typography variant="body2" fontWeight={500}>{item.name}</Typography></TableCell>
                      <TableCell>{item.quantity}</TableCell>
                      <TableCell>{item.unit}</TableCell>
                      <TableCell>{item.specifications || '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="subtitle1" fontWeight={600} mb={2}>Vendors Invited ({rfq.vendors?.length})</Typography>
              {rfq.vendors?.length === 0 ? <Typography color="text.secondary">No vendors invited</Typography> : (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
                  {rfq.vendors?.map(v => (
                    <Box key={v.id} sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1.5, border: '1px solid #e8ecf0', borderRadius: 2, cursor: 'pointer' }} onClick={() => navigate(`/vendors/${v.id}`)}>
                      <Avatar sx={{ width: 30, height: 30, fontSize: 12 }}>{v.name?.charAt(0)}</Avatar>
                      <Box><Typography variant="body2" fontWeight={500}>{v.name}</Typography><StatusChip status={v.invite_status} /></Box>
                    </Box>
                  ))}
                </Box>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Typography variant="subtitle1" fontWeight={600} mb={2}>Quotations Received ({rfq.quotations?.length})</Typography>
              {rfq.quotations?.length === 0 ? <Typography color="text.secondary">No quotations received yet</Typography> : (
                <Table size="small">
                  <TableHead><TableRow sx={{ background: '#F5F7FA' }}>
                    {['Quotation No.', 'Vendor', 'Amount', 'Delivery (days)', 'Status', 'Action'].map(h => <TableCell key={h} sx={{ fontWeight: 600 }}>{h}</TableCell>)}
                  </TableRow></TableHead>
                  <TableBody>
                    {rfq.quotations?.map(q => (
                      <TableRow key={q.id} hover sx={{ cursor: 'pointer' }} onClick={() => navigate(`/quotations/${q.id}`)}>
                        <TableCell sx={{ color: '#1565C0', fontWeight: 600 }}>{q.quotation_number}</TableCell>
                        <TableCell>{q.vendor_name}</TableCell>
                        <TableCell>₹{Number(q.total_amount).toLocaleString('en-IN')}</TableCell>
                        <TableCell>{q.delivery_days}</TableCell>
                        <TableCell><StatusChip status={q.status} /></TableCell>
                        <TableCell><Button size="small" onClick={e => { e.stopPropagation(); navigate(`/quotations/${q.id}`); }}>View</Button></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

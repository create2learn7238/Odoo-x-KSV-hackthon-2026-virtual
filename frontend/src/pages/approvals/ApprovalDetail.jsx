import React, { useEffect, useState } from 'react';
import {
  Box, Card, CardContent, Grid, Typography, Button,
  TextField, Divider, Alert, Table, TableHead, TableRow,
  TableCell, TableBody, Chip
} from '@mui/material';
import { CheckCircle, Cancel } from '@mui/icons-material';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import PageHeader from '../../components/PageHeader';
import StatusChip from '../../components/StatusChip';
import { useAuth } from '../../context/AuthContext';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

export default function ApprovalDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, hasRole } = useAuth();
  const [approval, setApproval] = useState(null);
  const [remarks, setRemarks] = useState('');
  const [loading, setLoading] = useState(null);

  const fetchApproval = () => {
    api.get(`/approvals/${id}`).then(r => setApproval(r.data));
  };

  useEffect(() => { fetchApproval(); }, [id]);

  const handleAction = async (action) => {
    setLoading(action);
    try {
      await api.put(`/approvals/${id}/action`, { action, remarks });
      toast.success(`Quotation ${action}d successfully!`);
      fetchApproval();
    } catch {
      toast.error('Action failed');
    } finally {
      setLoading(null);
    }
  };

  if (!approval) return null;

  const canAct =
    hasRole('manager', 'admin') &&
    approval.status === 'pending' &&
    (approval.approver_id === user?.id || hasRole('admin'));

  // Timeline steps
  const timelineSteps = [
    {
      label: 'Quotation Submitted',
      desc: `by ${approval.vendor_name}`,
      time: format(new Date(approval.created_at), 'dd MMM yyyy'),
      done: true,
    },
    {
      label: 'Shortlisted by Procurement',
      desc: `by ${approval.requester_name}`,
      time: format(new Date(approval.created_at), 'dd MMM yyyy'),
      done: true,
    },
    {
      label: 'Pending Manager Review',
      desc: `Assigned to ${approval.approver_name}`,
      time: '',
      done: approval.status !== 'pending',
    },
    {
      label:
        approval.status === 'approved'
          ? 'Approved ✓'
          : approval.status === 'rejected'
          ? 'Rejected ✗'
          : 'Final Decision',
      desc: approval.remarks || '',
      time: approval.actioned_at
        ? format(new Date(approval.actioned_at), 'dd MMM yyyy')
        : '',
      done: approval.status !== 'pending',
    },
  ];

  return (
    <Box className="page-container">
      <PageHeader
        title="Approval Request"
        subtitle={approval.quotation_number}
        breadcrumbs={[
          { label: 'Dashboard', path: '/dashboard' },
          { label: 'Approvals', path: '/approvals' },
          { label: approval.quotation_number },
        ]}
      />

      {approval.status === 'pending' && canAct && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          ⏳ This quotation requires your review and approval before a Purchase Order can be generated.
        </Alert>
      )}

      <Grid container spacing={3}>
        {/* Left Column */}
        <Grid item xs={12} md={4}>
          {/* Approval Info Card */}
          <Card>
            <CardContent>
              <Typography variant="subtitle1" fontWeight={600} mb={2}>
                Approval Details
              </Typography>
              {[
                ['Status', <StatusChip status={approval.status} />],
                ['Quotation', approval.quotation_number],
                ['RFQ', approval.rfq_number],
                ['Vendor', approval.vendor_name],
                ['Amount', `₹${Number(approval.total_amount).toLocaleString('en-IN')}`],
                ['Requested By', approval.requester_name],
                ['Approver', approval.approver_name],
                ['Request Date', format(new Date(approval.created_at), 'dd MMM yyyy, HH:mm')],
                ['Actioned At', approval.actioned_at ? format(new Date(approval.actioned_at), 'dd MMM yyyy, HH:mm') : '—'],
              ].map(([label, value]) => (
                <Box
                  key={label}
                  sx={{
                    display: 'flex', justifyContent: 'space-between',
                    py: 1, borderBottom: '1px solid #f5f5f5',
                    flexWrap: 'wrap', gap: 1,
                  }}
                >
                  <Typography variant="body2" color="text.secondary">{label}</Typography>
                  <Typography variant="body2" fontWeight={500}>{value || '—'}</Typography>
                </Box>
              ))}

              {approval.remarks && (
                <Box sx={{ mt: 2, p: 2, background: '#FFF3E0', borderRadius: 2 }}>
                  <Typography variant="caption" color="text.secondary">Remarks</Typography>
                  <Typography variant="body2">{approval.remarks}</Typography>
                </Box>
              )}
            </CardContent>
          </Card>

          {/* Action Card */}
          {canAct && (
            <Card sx={{ mt: 3 }}>
              <CardContent>
                <Typography variant="subtitle1" fontWeight={600} mb={2}>
                  Take Action
                </Typography>
                <TextField
                  fullWidth
                  label="Remarks (optional)"
                  multiline
                  rows={3}
                  value={remarks}
                  onChange={e => setRemarks(e.target.value)}
                  sx={{ mb: 2 }}
                />
                <Box sx={{ display: 'flex', gap: 1.5 }}>
                  <Button
                    fullWidth variant="contained" color="success"
                    startIcon={<CheckCircle />}
                    disabled={loading === 'approve'}
                    onClick={() => handleAction('approve')}
                  >
                    {loading === 'approve' ? 'Approving...' : 'Approve'}
                  </Button>
                  <Button
                    fullWidth variant="contained" color="error"
                    startIcon={<Cancel />}
                    disabled={loading === 'reject'}
                    onClick={() => handleAction('reject')}
                  >
                    {loading === 'reject' ? 'Rejecting...' : 'Reject'}
                  </Button>
                </Box>
              </CardContent>
            </Card>
          )}

          {approval.status === 'approved' && (
            <Button
              variant="contained" fullWidth sx={{ mt: 3 }}
              onClick={() => navigate('/purchase-orders')}
            >
              View Purchase Orders →
            </Button>
          )}
        </Grid>

        {/* Right Column */}
        <Grid item xs={12} md={8}>
          {/* Items Table */}
          <Card>
            <CardContent>
              <Typography variant="subtitle1" fontWeight={600} mb={2}>
                Quotation Items
              </Typography>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ background: '#F5F7FA' }}>
                    {['#', 'Item', 'Qty', 'Unit Price', 'Tax %', 'Total'].map(h => (
                      <TableCell key={h} sx={{ fontWeight: 600 }}>{h}</TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {approval.items?.map((item, i) => (
                    <TableRow key={i}>
                      <TableCell>{i + 1}</TableCell>
                      <TableCell>{item.name}</TableCell>
                      <TableCell>{item.quantity}</TableCell>
                      <TableCell>₹{Number(item.unit_price).toLocaleString('en-IN')}</TableCell>
                      <TableCell>{item.tax_percent}%</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>
                        ₹{Number(item.total_price).toLocaleString('en-IN')}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
                <Typography variant="h6" fontWeight={700} color="primary.main">
                  Total: ₹{Number(approval.total_amount).toLocaleString('en-IN')}
                </Typography>
              </Box>
            </CardContent>
          </Card>

          {/* Approval Timeline */}
          <Card sx={{ mt: 3 }}>
            <CardContent>
              <Typography variant="subtitle1" fontWeight={600} mb={3}>
                Approval Timeline
              </Typography>

              {timelineSteps.map((step, i) => (
                <Box key={i} sx={{ display: 'flex', gap: 2, mb: i < timelineSteps.length - 1 ? 0 : 0 }}>
                  {/* Dot + Line */}
                  <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <Box sx={{
                      width: 28, height: 28, borderRadius: '50%',
                      background: step.done ? '#1565C0' : '#e0e0e0',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      flexShrink: 0, mt: 0.3,
                    }}>
                      <CheckCircle sx={{ fontSize: 16, color: step.done ? 'white' : '#bbb' }} />
                    </Box>
                    {i < timelineSteps.length - 1 && (
                      <Box sx={{
                        width: 2, flex: 1, minHeight: 32,
                        background: step.done ? '#1565C0' : '#e0e0e0',
                        mt: 0.5, mb: 0.5,
                      }} />
                    )}
                  </Box>

                  {/* Content */}
                  <Box sx={{ pb: 3, flex: 1 }}>
                    <Typography variant="body2" fontWeight={600}>
                      {step.label}
                    </Typography>
                    {step.desc && (
                      <Typography variant="caption" color="text.secondary" display="block">
                        {step.desc}
                      </Typography>
                    )}
                    {step.time && (
                      <Typography variant="caption" color="text.secondary" display="block">
                        {step.time}
                      </Typography>
                    )}
                  </Box>
                </Box>
              ))}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

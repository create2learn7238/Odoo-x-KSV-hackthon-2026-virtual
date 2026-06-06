import React, { useEffect, useState } from 'react';
import {
  Box, Grid, Card, CardContent, Typography, Button,
  Skeleton, Avatar, List, ListItem, ListItemText, ListItemAvatar, Chip
} from '@mui/material';
import {
  Business, Assignment, ShoppingCart, Receipt,
  CheckCircle, TrendingUp, Add, ArrowForward
} from '@mui/icons-material';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import StatusChip from '../components/StatusChip';
import { format } from 'date-fns';

const COLORS = ['#1565C0', '#00897B', '#E65100', '#7B1FA2', '#C62828', '#2E7D32'];

const StatCard = ({ icon, label, value, color, sub, onClick }) => (
  <Card
    onClick={onClick}
    sx={{
      cursor: onClick ? 'pointer' : 'default',
      transition: '0.2s',
      height: '100%',
      '&:hover': onClick ? { transform: 'translateY(-2px)', boxShadow: 4 } : {},
    }}
  >
    <CardContent>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Box>
          <Typography variant="body2" color="text.secondary" fontWeight={500}>{label}</Typography>
          <Typography variant="h4" fontWeight={800} mt={0.5}>
            {value ?? <Skeleton width={60} />}
          </Typography>
          {sub && <Typography variant="caption" color="text.secondary">{sub}</Typography>}
        </Box>
        <Avatar sx={{ bgcolor: `${color}.light`, color: `${color}.dark`, width: 48, height: 48 }}>
          {icon}
        </Avatar>
      </Box>
    </CardContent>
  </Card>
);

export default function Dashboard() {
  const { user, hasRole } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/reports/dashboard-stats')
      .then((res) => { setData(res.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const s = data?.stats || {};

  return (
    <Box className="page-container">
      {/* Greeting */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4">
          Welcome, {user?.name?.split(' ')[0]} 👋
        </Typography>
        <Typography variant="body2" color="text.secondary" mt={0.5}>
          {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          {' · '}
          {user?.role?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
        </Typography>
      </Box>

      {/* Stat Cards */}
      <Grid container spacing={2.5} sx={{ mb: 4 }}>
        {[
          { icon: <Business />,    label: 'Total Vendors',      value: loading ? null : s.total_vendors,        color: 'primary', sub: `${s.active_vendors ?? 0} active`,       path: '/vendors' },
          { icon: <Assignment />,  label: 'Active RFQs',        value: loading ? null : s.open_rfqs,            color: 'warning', sub: `${s.total_rfqs ?? 0} total`,             path: '/rfqs' },
          { icon: <CheckCircle />, label: 'Pending Approvals',  value: loading ? null : s.pending_approvals,    color: 'error',   sub: 'Requires action',                        path: '/approvals' },
          { icon: <TrendingUp />,  label: 'Purchase Orders',    value: loading ? null : s.total_purchase_orders,color: 'success', sub: `${s.total_invoices ?? 0} invoices`,      path: '/purchase-orders' },
        ].map((card) => (
          <Grid item xs={12} sm={6} md={3} key={card.label}>
            <StatCard {...card} onClick={() => navigate(card.path)} />
          </Grid>
        ))}
      </Grid>

      {/* Quick Actions */}
      {hasRole('admin', 'procurement_officer') && (
        <Box sx={{ mb: 4 }}>
          <Typography variant="h6" mb={2}>Quick Actions</Typography>
          <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
            <Button variant="contained" startIcon={<Add />} onClick={() => navigate('/rfqs/new')}>
              Create RFQ
            </Button>
            <Button variant="outlined" startIcon={<Add />} onClick={() => navigate('/vendors/new')}>
              Add Vendor
            </Button>
            <Button variant="outlined" startIcon={<Add />} onClick={() => navigate('/quotations/new')}>
              Submit Quotation
            </Button>
          </Box>
        </Box>
      )}

      <Grid container spacing={3}>
        {/* Monthly Spending Chart */}
        {data?.monthly_spending?.length > 0 && (
          <Grid item xs={12} lg={8}>
            <Card>
              <CardContent>
                <Typography variant="h6" mb={2}>Monthly Spending Trend</Typography>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={data.monthly_spending}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `₹${(v / 100000).toFixed(0)}L`} />
                    <Tooltip formatter={(v) => [`₹${Number(v).toLocaleString('en-IN')}`, 'Spend']} />
                    <Bar dataKey="total" fill="#1565C0" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </Grid>
        )}

        {/* Category Spending Pie */}
        {data?.category_spending?.length > 0 && (
          <Grid item xs={12} lg={4}>
            <Card>
              <CardContent>
                <Typography variant="h6" mb={2}>Spending by Category</Typography>
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie
                      data={data.category_spending}
                      dataKey="total" nameKey="category"
                      cx="50%" cy="50%" outerRadius={90}
                      label={({ category, percent }) => `${category} ${(percent * 100).toFixed(0)}%`}
                      labelLine={false} fontSize={11}
                    >
                      {data.category_spending.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => `₹${Number(v).toLocaleString('en-IN')}`} />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </Grid>
        )}

        {/* Recent Purchase Orders */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">Recent Purchase Orders</Typography>
                <Button size="small" endIcon={<ArrowForward />} onClick={() => navigate('/purchase-orders')}>
                  View All
                </Button>
              </Box>
              <List dense disablePadding>
                {loading
                  ? [1, 2, 3].map(i => <Skeleton key={i} height={50} sx={{ mb: 1 }} />)
                  : data?.recent_purchase_orders?.length === 0
                    ? <Typography color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>No purchase orders yet</Typography>
                    : data?.recent_purchase_orders?.map((po) => (
                      <ListItem
                        key={po.id} divider
                        sx={{ cursor: 'pointer', borderRadius: 1, '&:hover': { background: '#f5f5f5' } }}
                        onClick={() => navigate(`/purchase-orders/${po.id}`)}
                      >
                        <ListItemAvatar>
                          <Avatar sx={{ bgcolor: 'primary.light', width: 36, height: 36 }}>
                            <ShoppingCart sx={{ fontSize: 18 }} />
                          </Avatar>
                        </ListItemAvatar>
                        <ListItemText
                          primary={po.po_number}
                          secondary={`${po.vendor_name} · ₹${Number(po.total_amount).toLocaleString('en-IN')}`}
                        />
                        <StatusChip status={po.status} />
                      </ListItem>
                    ))
                }
              </List>
            </CardContent>
          </Card>
        </Grid>

        {/* Recent Invoices */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">Recent Invoices</Typography>
                <Button size="small" endIcon={<ArrowForward />} onClick={() => navigate('/invoices')}>
                  View All
                </Button>
              </Box>
              <List dense disablePadding>
                {loading
                  ? [1, 2, 3].map(i => <Skeleton key={i} height={50} sx={{ mb: 1 }} />)
                  : data?.recent_invoices?.length === 0
                    ? <Typography color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>No invoices yet</Typography>
                    : data?.recent_invoices?.map((inv) => (
                      <ListItem
                        key={inv.id} divider
                        sx={{ cursor: 'pointer', borderRadius: 1, '&:hover': { background: '#f5f5f5' } }}
                        onClick={() => navigate(`/invoices/${inv.id}`)}
                      >
                        <ListItemAvatar>
                          <Avatar sx={{ bgcolor: 'success.light', width: 36, height: 36 }}>
                            <Receipt sx={{ fontSize: 18 }} />
                          </Avatar>
                        </ListItemAvatar>
                        <ListItemText
                          primary={inv.invoice_number}
                          secondary={`${inv.vendor_name} · ₹${Number(inv.total_amount).toLocaleString('en-IN')}`}
                        />
                        <StatusChip status={inv.status} />
                      </ListItem>
                    ))
                }
              </List>
            </CardContent>
          </Card>
        </Grid>

        {/* Top Vendors */}
        {data?.vendor_performance?.length > 0 && (
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="h6">Top Vendor Performance</Typography>
                  <Button size="small" endIcon={<ArrowForward />} onClick={() => navigate('/reports')}>
                    View Report
                  </Button>
                </Box>
                <Box sx={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                    <thead>
                      <tr style={{ background: '#F5F7FA' }}>
                        {['Vendor', 'Category', 'Orders', 'Rating', 'Status'].map(h => (
                          <th key={h} style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 600, fontSize: 11, color: '#555', textTransform: 'uppercase' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {data.vendor_performance.slice(0, 5).map((v, i) => (
                        <tr key={i} style={{ borderTop: '1px solid #f0f0f0' }}>
                          <td style={{ padding: '10px 12px', fontWeight: 500 }}>{v.name}</td>
                          <td style={{ padding: '10px 12px', color: '#666' }}>{v.category || '—'}</td>
                          <td style={{ padding: '10px 12px' }}>{v.total_orders}</td>
                          <td style={{ padding: '10px 12px' }}>{'⭐'.repeat(Math.round(v.rating))} {v.rating}</td>
                          <td style={{ padding: '10px 12px' }}><StatusChip status={v.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        )}
      </Grid>
    </Box>
  );
}

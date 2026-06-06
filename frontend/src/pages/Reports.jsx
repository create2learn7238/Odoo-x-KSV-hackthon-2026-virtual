import React, { useEffect, useState } from 'react';
import { Box, Card, CardContent, Grid, Typography, Button, Table, TableHead, TableRow, TableCell, TableBody, Rating, MenuItem, TextField } from '@mui/material';
import { Download, TrendingUp, Business, ShoppingCart } from '@mui/icons-material';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import api from '../services/api';
import PageHeader from '../components/PageHeader';
import { useAuth } from '../context/AuthContext';

const COLORS = ['#1565C0', '#00897B', '#E65100', '#7B1FA2', '#C62828', '#2E7D32', '#F57F17'];

export default function Reports() {
  const { hasRole } = useAuth();
  const [stats, setStats] = useState(null);
  const [performance, setPerformance] = useState([]);
  const [spending, setSpending] = useState(null);

  useEffect(() => {
    api.get('/reports/dashboard-stats').then(r => setStats(r.data));
    api.get('/reports/vendor-performance').then(r => setPerformance(r.data));
    api.get('/reports/spending-summary').then(r => setSpending(r.data));
  }, []);

  const exportData = (type) => {
    window.open(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/reports/export?type=${type}`, '_blank');
  };

  return (
    <Box className="page-container">
      <PageHeader
        title="Reports & Analytics"
        subtitle="Procurement insights and trends"
        breadcrumbs={[{ label: 'Dashboard', path: '/dashboard' }, { label: 'Reports' }]}
        actions={hasRole('admin', 'manager') && (
          <Box sx={{ display: 'flex', gap: 1 }}>
            {[['vendors', 'Vendors'], ['purchase_orders', 'POs'], ['invoices', 'Invoices']].map(([t, l]) => (
              <Button key={t} variant="outlined" size="small" startIcon={<Download />} onClick={() => exportData(t)}>Export {l}</Button>
            ))}
          </Box>
        )}
      />

      {/* Stats Overview */}
      <Grid container spacing={2.5} sx={{ mb: 4 }}>
        {[
          { icon: <Business />, label: 'Total Vendors', value: stats?.stats?.total_vendors, color: '#1565C0' },
          { icon: <TrendingUp />, label: 'Open RFQs', value: stats?.stats?.open_rfqs, color: '#E65100' },
          { icon: <ShoppingCart />, label: 'Purchase Orders', value: stats?.stats?.total_purchase_orders, color: '#2E7D32' },
          { icon: <ShoppingCart />, label: 'Invoices', value: stats?.stats?.total_invoices, color: '#7B1FA2' },
        ].map(({ icon, label, value, color }) => (
          <Grid item xs={12} sm={6} md={3} key={label}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Box sx={{ bgcolor: `${color}15`, color: color, p: 1.5, borderRadius: 2 }}>{icon}</Box>
                  <Box><Typography variant="caption" color="text.secondary">{label}</Typography><Typography variant="h5" fontWeight={800}>{value ?? '—'}</Typography></Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={3}>
        {/* Monthly Spend */}
        {stats?.monthly_spending?.length > 0 && (
          <Grid item xs={12} lg={8}>
            <Card>
              <CardContent>
                <Typography variant="h6" mb={2}>Monthly Spending Trend</Typography>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={stats.monthly_spending}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} tickFormatter={v => `₹${(v / 100000).toFixed(0)}L`} />
                    <Tooltip formatter={v => [`₹${Number(v).toLocaleString('en-IN')}`, 'Spending']} />
                    <Bar dataKey="total" fill="#1565C0" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </Grid>
        )}

        {/* Category Breakdown */}
        {stats?.category_spending?.length > 0 && (
          <Grid item xs={12} lg={4}>
            <Card>
              <CardContent>
                <Typography variant="h6" mb={2}>Category Breakdown</Typography>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie data={stats.category_spending} dataKey="total" nameKey="category" cx="50%" cy="50%" outerRadius={100}>
                      {stats.category_spending.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={v => `₹${Number(v).toLocaleString('en-IN')}`} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </Grid>
        )}

        {/* Vendor Performance Table */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" mb={2}>Vendor Performance</Typography>
              <Box sx={{ overflowX: 'auto' }}>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ background: '#F5F7FA' }}>
                      {['Vendor', 'Category', 'Rating', 'Orders', 'Total Spend', 'Quotations', 'Status'].map(h => (
                        <TableCell key={h} sx={{ fontWeight: 700, fontSize: 12, textTransform: 'uppercase' }}>{h}</TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {performance.map((v, i) => (
                      <TableRow key={i} hover>
                        <TableCell sx={{ fontWeight: 600 }}>{v.name}</TableCell>
                        <TableCell>{v.category || '—'}</TableCell>
                        <TableCell><Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}><Rating value={Number(v.rating)} precision={0.5} readOnly size="small" /><Typography variant="caption">{v.rating}</Typography></Box></TableCell>
                        <TableCell>{v.po_count}</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>₹{Number(v.total_spend).toLocaleString('en-IN')}</TableCell>
                        <TableCell>{v.quotation_count}</TableCell>
                        <TableCell><span style={{ padding: '2px 8px', borderRadius: 12, fontSize: 12, fontWeight: 600, background: v.status === 'active' ? '#E8F5E9' : '#FFF3E0', color: v.status === 'active' ? '#2E7D32' : '#E65100' }}>{v.status}</span></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Spending Summary */}
        {spending?.data?.length > 0 && (
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2, alignItems: 'center' }}>
                  <Typography variant="h6">Spending Summary</Typography>
                  <Typography variant="h6" color="primary.main" fontWeight={700}>Grand Total: ₹{Number(spending.grand_total).toLocaleString('en-IN')}</Typography>
                </Box>
                <Table size="small">
                  <TableHead><TableRow sx={{ background: '#F5F7FA' }}>
                    {['Period', 'Invoices', 'Total Spend', 'Tax Amount'].map(h => <TableCell key={h} sx={{ fontWeight: 700 }}>{h}</TableCell>)}
                  </TableRow></TableHead>
                  <TableBody>
                    {spending.data.map((row, i) => (
                      <TableRow key={i} hover>
                        <TableCell>{new Date(row.period).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</TableCell>
                        <TableCell>{row.count}</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>₹{Number(row.total).toLocaleString('en-IN')}</TableCell>
                        <TableCell>₹{Number(row.total_tax).toLocaleString('en-IN')}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </Grid>
        )}
      </Grid>
    </Box>
  );
}

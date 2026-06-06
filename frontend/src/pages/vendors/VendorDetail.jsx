import React, { useEffect, useState } from 'react';
import { Box, Card, CardContent, Grid, Typography, Button, Avatar, Divider, Rating, Tab, Tabs, Chip } from '@mui/material';
import { Edit, Email, Phone, Language, LocationOn, Business, ArrowBack } from '@mui/icons-material';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import PageHeader from '../../components/PageHeader';
import StatusChip from '../../components/StatusChip';
import { useAuth } from '../../context/AuthContext';

export default function VendorDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const [vendor, setVendor] = useState(null);
  const [tab, setTab] = useState(0);

  useEffect(() => { api.get(`/vendors/${id}`).then(r => setVendor(r.data)); }, [id]);

  if (!vendor) return null;

  const InfoRow = ({ icon, label, value }) => value ? (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
      <Box sx={{ color: 'primary.main' }}>{icon}</Box>
      <Box><Typography variant="caption" color="text.secondary">{label}</Typography><Typography variant="body2" fontWeight={500}>{value}</Typography></Box>
    </Box>
  ) : null;

  return (
    <Box className="page-container">
      <PageHeader
        title={vendor.name}
        breadcrumbs={[{ label: 'Dashboard', path: '/dashboard' }, { label: 'Vendors', path: '/vendors' }, { label: vendor.name }]}
        actions={hasRole('admin', 'procurement_officer') && (
          <Button variant="contained" startIcon={<Edit />} onClick={() => navigate(`/vendors/${id}/edit`)}>Edit</Button>
        )}
      />

      <Grid container spacing={3}>
        {/* Profile Card */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent sx={{ textAlign: 'center', py: 4 }}>
              <Avatar sx={{ bgcolor: 'primary.main', width: 80, height: 80, fontSize: 32, fontWeight: 700, mx: 'auto', mb: 2 }}>
                {vendor.name?.charAt(0)}
              </Avatar>
              <Typography variant="h6" fontWeight={700}>{vendor.name}</Typography>
              <Typography variant="body2" color="text.secondary">{vendor.company_name}</Typography>
              <Box sx={{ my: 2 }}>
                <StatusChip status={vendor.status} size="medium" />
              </Box>
              {vendor.category && <Chip label={vendor.category} variant="outlined" size="small" sx={{ mb: 2 }} />}
              <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 1 }}>
                <Rating value={Number(vendor.rating)} precision={0.5} readOnly />
                <Typography variant="body2" color="text.secondary">({vendor.rating})</Typography>
              </Box>
              <Typography variant="caption" color="text.secondary" display="block" mt={1}>{vendor.total_orders} purchase orders</Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Details Card */}
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }}>
                <Tab label="Contact Info" /><Tab label="Tax & Legal" /><Tab label="Address" />
              </Tabs>

              {tab === 0 && (
                <Box>
                  <InfoRow icon={<Email />} label="Email" value={vendor.email} />
                  <InfoRow icon={<Phone />} label="Phone" value={vendor.phone} />
                  <InfoRow icon={<Business />} label="Contact Person" value={vendor.contact_person} />
                  <InfoRow icon={<Language />} label="Website" value={vendor.website} />
                </Box>
              )}
              {tab === 1 && (
                <Box>
                  <Grid container spacing={2}>
                    {[['GST Number', vendor.gst_number], ['PAN Number', vendor.pan_number]].map(([label, value]) => (
                      <Grid item xs={12} sm={6} key={label}>
                        <Typography variant="caption" color="text.secondary">{label}</Typography>
                        <Typography variant="body1" fontWeight={500}>{value || '—'}</Typography>
                      </Grid>
                    ))}
                  </Grid>
                </Box>
              )}
              {tab === 2 && (
                <Box>
                  <InfoRow icon={<LocationOn />} label="Address" value={[vendor.address, vendor.city, vendor.state, vendor.pincode, vendor.country].filter(Boolean).join(', ')} />
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

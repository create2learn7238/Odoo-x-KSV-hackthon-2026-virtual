import React, { useState } from 'react';
import { Box, Card, CardContent, Grid, Typography, Button, TextField, Avatar, Chip, Alert } from '@mui/material';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import PageHeader from '../components/PageHeader';
import toast from 'react-hot-toast';

const roleColors = { admin: 'error', procurement_officer: 'primary', manager: 'warning', vendor: 'success' };
const roleLabels = { admin: 'Admin', procurement_officer: 'Procurement Officer', manager: 'Manager', vendor: 'Vendor' };

export default function Profile() {
  const { user } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    department: user?.department || '',
  });
  const [passwords, setPasswords] = useState({
    current_password: '',
    new_password: '',
    confirm: '',
  });
  const [saving, setSaving] = useState(false);
  const [changingPass, setChangingPass] = useState(false);
  const [passError, setPassError] = useState('');

  const saveProfile = async () => {
    if (!form.name.trim()) return toast.error('Name is required');
    setSaving(true);
    try {
      await api.put(`/users/${user.id}`, form);
      toast.success('Profile updated successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async () => {
    setPassError('');
    if (!passwords.current_password || !passwords.new_password || !passwords.confirm)
      return setPassError('All password fields are required');
    if (passwords.new_password.length < 6)
      return setPassError('New password must be at least 6 characters');
    if (passwords.new_password !== passwords.confirm)
      return setPassError('New passwords do not match');

    setChangingPass(true);
    try {
      await api.put('/auth/change-password', {
        current_password: passwords.current_password,
        new_password: passwords.new_password,
      });
      toast.success('Password changed successfully!');
      setPasswords({ current_password: '', new_password: '', confirm: '' });
    } catch (err) {
      setPassError(err.response?.data?.message || 'Failed to change password');
    } finally {
      setChangingPass(false);
    }
  };

  return (
    <Box className="page-container">
      <PageHeader
        title="My Profile"
        subtitle="Manage your account information"
        breadcrumbs={[{ label: 'Dashboard', path: '/dashboard' }, { label: 'Profile' }]}
      />

      <Grid container spacing={3}>
        {/* Avatar Card */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent sx={{ textAlign: 'center', py: 4 }}>
              <Avatar sx={{ bgcolor: 'primary.main', width: 90, height: 90, fontSize: 36, fontWeight: 700, mx: 'auto', mb: 2 }}>
                {user?.name?.charAt(0).toUpperCase()}
              </Avatar>
              <Typography variant="h6" fontWeight={700}>{user?.name}</Typography>
              <Typography variant="body2" color="text.secondary" mb={2}>{user?.email}</Typography>
              <Chip
                label={roleLabels[user?.role] || user?.role}
                color={roleColors[user?.role] || 'default'}
                sx={{ fontWeight: 600 }}
              />
              {user?.department && (
                <Typography variant="body2" color="text.secondary" mt={1.5}>
                  🏢 {user.department}
                </Typography>
              )}
              {user?.phone && (
                <Typography variant="body2" color="text.secondary" mt={0.5}>
                  📞 {user.phone}
                </Typography>
              )}
              <Typography variant="caption" color="text.secondary" display="block" mt={2}>
                Member since {user?.created_at ? new Date(user.created_at).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) : '—'}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={8}>
          {/* Personal Info */}
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="subtitle1" fontWeight={600} mb={2}>Personal Information</Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth label="Full Name" value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth label="Email Address" value={user?.email} disabled
                    helperText="Email cannot be changed" />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth label="Phone Number" value={form.phone}
                    onChange={e => setForm({ ...form, phone: e.target.value })}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth label="Department" value={form.department}
                    onChange={e => setForm({ ...form, department: e.target.value })}
                  />
                </Grid>
              </Grid>
              <Button
                variant="contained" sx={{ mt: 2.5 }}
                disabled={saving} onClick={saveProfile}
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </CardContent>
          </Card>

          {/* Change Password */}
          <Card>
            <CardContent>
              <Typography variant="subtitle1" fontWeight={600} mb={2}>Change Password</Typography>
              {passError && <Alert severity="error" sx={{ mb: 2 }}>{passError}</Alert>}
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <TextField
                    fullWidth label="Current Password" type="password"
                    value={passwords.current_password}
                    onChange={e => setPasswords({ ...passwords, current_password: e.target.value })}
                    autoComplete="current-password"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth label="New Password" type="password"
                    value={passwords.new_password}
                    onChange={e => setPasswords({ ...passwords, new_password: e.target.value })}
                    helperText="Minimum 6 characters"
                    autoComplete="new-password"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth label="Confirm New Password" type="password"
                    value={passwords.confirm}
                    onChange={e => setPasswords({ ...passwords, confirm: e.target.value })}
                    autoComplete="new-password"
                  />
                </Grid>
              </Grid>
              <Button
                variant="outlined" sx={{ mt: 2.5 }}
                disabled={changingPass} onClick={changePassword}
              >
                {changingPass ? 'Changing...' : 'Change Password'}
              </Button>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

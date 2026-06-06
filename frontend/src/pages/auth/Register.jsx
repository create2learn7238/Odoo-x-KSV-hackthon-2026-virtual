import React, { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { TextField, Button, Typography, Link, Alert, MenuItem, Grid } from '@mui/material';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'procurement_officer', phone: '', department: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(form);
      toast.success('Account created successfully!');
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <>
      <Typography variant="h5" fontWeight={700} mb={0.5}>Create account</Typography>
      <Typography variant="body2" color="text.secondary" mb={3}>Join VendorBridge ERP platform</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <form onSubmit={handleSubmit}>
        <Grid container spacing={1.5}>
          <Grid item xs={12}><TextField fullWidth label="Full Name" value={form.name} onChange={set('name')} required /></Grid>
          <Grid item xs={12}><TextField fullWidth label="Email Address" type="email" value={form.email} onChange={set('email')} required /></Grid>
          <Grid item xs={12}><TextField fullWidth label="Password" type="password" value={form.password} onChange={set('password')} required /></Grid>
          <Grid item xs={12} sm={6}><TextField fullWidth label="Phone" value={form.phone} onChange={set('phone')} /></Grid>
          <Grid item xs={12} sm={6}><TextField fullWidth label="Department" value={form.department} onChange={set('department')} /></Grid>
          <Grid item xs={12}>
            <TextField fullWidth select label="Role" value={form.role} onChange={set('role')}>
              <MenuItem value="procurement_officer">Procurement Officer</MenuItem>
              <MenuItem value="manager">Manager / Approver</MenuItem>
              <MenuItem value="vendor">Vendor</MenuItem>
            </TextField>
          </Grid>
        </Grid>
        <Button type="submit" fullWidth variant="contained" size="large" disabled={loading} sx={{ mt: 3, py: 1.4 }}>
          {loading ? 'Creating account...' : 'Create Account'}
        </Button>
      </form>
      <Typography variant="body2" textAlign="center" mt={3}>
        Already have an account? <Link component={RouterLink} to="/login">Sign in</Link>
      </Typography>
    </>
  );
}

import React, { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { TextField, Button, Typography, Link, Box, Alert, IconButton, InputAdornment } from '@mui/material';
import { Visibility, VisibilityOff, Login as LoginIcon } from '@mui/icons-material';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      toast.success(`Welcome back, ${user.name}!`);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const demoLogin = (email, password) => setForm({ email, password });

  return (
    <>
      <Typography variant="h5" fontWeight={700} mb={0.5}>Welcome back</Typography>
      <Typography variant="body2" color="text.secondary" mb={3}>
        Sign in to your VendorBridge account
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <form onSubmit={handleSubmit}>
        <TextField
          fullWidth label="Email Address" type="email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          margin="normal" required
          autoComplete="email"
        />
        <TextField
          fullWidth label="Password"
          type={showPass ? 'text' : 'password'}
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          margin="normal" required
          autoComplete="current-password"
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                <IconButton onClick={() => setShowPass(!showPass)} edge="end">
                  {showPass ? <VisibilityOff /> : <Visibility />}
                </IconButton>
              </InputAdornment>
            ),
          }}
        />

        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 2, mt: 0.5 }}>
          <Link component={RouterLink} to="/forgot-password" variant="body2">
            Forgot password?
          </Link>
        </Box>

        <Button
          type="submit" fullWidth variant="contained" size="large"
          disabled={loading} startIcon={<LoginIcon />}
          sx={{ py: 1.4 }}
        >
          {loading ? 'Signing in...' : 'Sign In'}
        </Button>
      </form>

      <Typography variant="body2" sx={{ textAlign: 'center', mt: 3 }}>
        Don't have an account?{' '}
        <Link component={RouterLink} to="/register">Create one</Link>
      </Typography>

      {/* Demo Credentials */}
      <Box sx={{ mt: 4, p: 2, background: '#F5F7FA', borderRadius: 2 }}>
        <Typography variant="caption" fontWeight={600} color="text.secondary" display="block" mb={1.5}>
          DEMO ACCOUNTS — click to fill
        </Typography>
        {[
          { role: 'Admin',   email: 'admin@vendorbridge.com',   password: 'Admin@123' },
          { role: 'Officer', email: 'officer@vendorbridge.com', password: 'Officer@123' },
          { role: 'Manager', email: 'manager@vendorbridge.com', password: 'Manager@123' },
          { role: 'Vendor',  email: 'vendor@vendorbridge.com',  password: 'Vendor@123' },
        ].map((d) => (
          <Box
            key={d.role}
            onClick={() => demoLogin(d.email, d.password)}
            sx={{
              cursor: 'pointer', display: 'flex', justifyContent: 'space-between',
              py: 0.8, px: 1, borderRadius: 1,
              '&:hover': { background: '#e8ecf0' },
            }}
          >
            <Typography variant="caption" fontWeight={600}>{d.role}</Typography>
            <Typography variant="caption" color="text.secondary">{d.email}</Typography>
          </Box>
        ))}
      </Box>
    </>
  );
}

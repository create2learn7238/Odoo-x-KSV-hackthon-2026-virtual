import React, { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { TextField, Button, Typography, Link, Alert } from '@mui/material';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email });
      setSent(true);
      toast.success('Reset link sent!');
    } catch {
      toast.error('Failed to send reset link');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Typography variant="h5" fontWeight={700} mb={0.5}>Forgot Password</Typography>
      <Typography variant="body2" color="text.secondary" mb={3}>Enter your email to receive a password reset link</Typography>
      {sent ? (
        <Alert severity="success">A password reset link has been sent to your email address. Check your inbox.</Alert>
      ) : (
        <form onSubmit={handleSubmit}>
          <TextField fullWidth label="Email Address" type="email" value={email} onChange={(e) => setEmail(e.target.value)} margin="normal" required />
          <Button type="submit" fullWidth variant="contained" size="large" disabled={loading} sx={{ mt: 2, py: 1.4 }}>
            {loading ? 'Sending...' : 'Send Reset Link'}
          </Button>
        </form>
      )}
      <Typography variant="body2" textAlign="center" mt={3}>
        <Link component={RouterLink} to="/login">← Back to Sign In</Link>
      </Typography>
    </>
  );
}

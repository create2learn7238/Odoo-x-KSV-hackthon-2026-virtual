import React from 'react';
import { Outlet } from 'react-router-dom';
import { Box, Paper, Typography } from '@mui/material';
import BusinessIcon from '@mui/icons-material/Business';

export default function AuthLayout() {
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', background: 'linear-gradient(135deg, #1565C0 0%, #0D47A1 40%, #01579B 100%)' }}>
      {/* Left Panel */}
      <Box sx={{ flex: 1, display: { xs: 'none', md: 'flex' }, flexDirection: 'column', justifyContent: 'center', alignItems: 'center', p: 6, color: 'white' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 4 }}>
          <BusinessIcon sx={{ fontSize: 56, mr: 2 }} />
          <Typography variant="h3" fontWeight={800}>VendorBridge</Typography>
        </Box>
        <Typography variant="h5" sx={{ mb: 3, textAlign: 'center', opacity: 0.9 }}>Procurement & Vendor Management ERP</Typography>
        <Typography variant="body1" sx={{ textAlign: 'center', opacity: 0.75, maxWidth: 400, lineHeight: 1.8 }}>
          Streamline your procurement process with centralized vendor management, automated RFQs, quotation comparison, and real-time approvals.
        </Typography>
        <Box sx={{ mt: 6, display: 'flex', gap: 3, flexWrap: 'wrap', justifyContent: 'center' }}>
          {['Vendor Management', 'RFQ Creation', 'Quote Comparison', 'Approval Workflow', 'Invoice Generation', 'Analytics Dashboard'].map((f) => (
            <Box key={f} sx={{ background: 'rgba(255,255,255,0.15)', borderRadius: 2, px: 2, py: 1, fontSize: 13 }}>{f}</Box>
          ))}
        </Box>
      </Box>

      {/* Right Panel - Form */}
      <Box sx={{ width: { xs: '100%', md: 480 }, display: 'flex', alignItems: 'center', justifyContent: 'center', p: 3, background: { md: 'rgba(255,255,255,0.05)' } }}>
        <Paper elevation={0} sx={{ width: '100%', maxWidth: 440, borderRadius: 3, p: { xs: 3, sm: 5 }, background: 'rgba(255,255,255,0.98)', backdropFilter: 'blur(20px)' }}>
          <Box sx={{ display: { xs: 'flex', md: 'none' }, alignItems: 'center', mb: 3, color: 'primary.main' }}>
            <BusinessIcon sx={{ mr: 1 }} />
            <Typography variant="h6" fontWeight={700}>VendorBridge</Typography>
          </Box>
          <Outlet />
        </Paper>
      </Box>
    </Box>
  );
}

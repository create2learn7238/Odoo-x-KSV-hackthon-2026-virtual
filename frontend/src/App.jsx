import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { CircularProgress, Box } from '@mui/material';

// Layouts
import MainLayout from './layouts/MainLayout';
import AuthLayout from './layouts/AuthLayout';

// Auth Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';

// App Pages
import Dashboard from './pages/Dashboard';
import VendorList from './pages/vendors/VendorList';
import VendorDetail from './pages/vendors/VendorDetail';
import VendorForm from './pages/vendors/VendorForm';
import RFQList from './pages/rfqs/RFQList';
import RFQDetail from './pages/rfqs/RFQDetail';
import RFQForm from './pages/rfqs/RFQForm';
import QuotationList from './pages/quotations/QuotationList';
import QuotationDetail from './pages/quotations/QuotationDetail';
import QuotationForm from './pages/quotations/QuotationForm';
import QuotationCompare from './pages/quotations/QuotationCompare';
import ApprovalList from './pages/approvals/ApprovalList';
import ApprovalDetail from './pages/approvals/ApprovalDetail';
import PurchaseOrderList from './pages/purchaseOrders/PurchaseOrderList';
import PurchaseOrderDetail from './pages/purchaseOrders/PurchaseOrderDetail';
import InvoiceList from './pages/invoices/InvoiceList';
import InvoiceDetail from './pages/invoices/InvoiceDetail';
import ActivityLogs from './pages/ActivityLogs';
import Reports from './pages/Reports';
import Profile from './pages/Profile';
import UserManagement from './pages/admin/UserManagement';

const ProtectedRoute = ({ children, roles }) => {
  const { user, loading } = useAuth();
  if (loading) return <Box display="flex" justifyContent="center" alignItems="center" height="100vh"><CircularProgress /></Box>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return children;
};

const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <Box display="flex" justifyContent="center" alignItems="center" height="100vh"><CircularProgress /></Box>;
  if (user) return <Navigate to="/dashboard" replace />;
  return children;
};

export default function App() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
        <Route path="/forgot-password" element={<PublicRoute><ForgotPassword /></PublicRoute>} />
      </Route>

      {/* Protected Routes */}
      <Route element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/profile" element={<Profile />} />

        {/* Vendors */}
        <Route path="/vendors" element={<VendorList />} />
        <Route path="/vendors/new" element={<VendorForm />} />
        <Route path="/vendors/:id" element={<VendorDetail />} />
        <Route path="/vendors/:id/edit" element={<VendorForm />} />

        {/* RFQs */}
        <Route path="/rfqs" element={<RFQList />} />
        <Route path="/rfqs/new" element={<RFQForm />} />
        <Route path="/rfqs/:id" element={<RFQDetail />} />
        <Route path="/rfqs/:id/compare" element={<QuotationCompare />} />

        {/* Quotations */}
        <Route path="/quotations" element={<QuotationList />} />
        <Route path="/quotations/new" element={<QuotationForm />} />
        <Route path="/quotations/:id" element={<QuotationDetail />} />

        {/* Approvals */}
        <Route path="/approvals" element={<ApprovalList />} />
        <Route path="/approvals/:id" element={<ApprovalDetail />} />

        {/* Purchase Orders */}
        <Route path="/purchase-orders" element={<PurchaseOrderList />} />
        <Route path="/purchase-orders/:id" element={<PurchaseOrderDetail />} />

        {/* Invoices */}
        <Route path="/invoices" element={<InvoiceList />} />
        <Route path="/invoices/:id" element={<InvoiceDetail />} />

        {/* Logs & Reports */}
        <Route path="/logs" element={<ProtectedRoute roles={['admin', 'manager']}><ActivityLogs /></ProtectedRoute>} />
        <Route path="/reports" element={<Reports />} />

        {/* Admin */}
        <Route path="/admin/users" element={<ProtectedRoute roles={['admin']}><UserManagement /></ProtectedRoute>} />
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

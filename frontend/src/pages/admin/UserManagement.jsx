import React, { useState, useEffect } from 'react';
import { Box, Avatar, Switch, IconButton, Tooltip, Chip, Alert } from '@mui/material';
import { Delete } from '@mui/icons-material';
import api from '../../services/api';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import { useAuth } from '../../context/AuthContext';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const roleColors = { admin: 'error', procurement_officer: 'primary', manager: 'warning', vendor: 'success' };
const roleLabels = { admin: 'Admin', procurement_officer: 'Procurement', manager: 'Manager', vendor: 'Vendor' };

export default function UserManagement() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchUsers(); }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/users');
      setUsers(res.data);
    } catch {
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const toggleStatus = async (id, current) => {
    if (id === currentUser.id) return toast.error('You cannot deactivate yourself');
    try {
      await api.put(`/users/${id}/status`, { is_active: !current });
      toast.success(`User ${!current ? 'activated' : 'deactivated'}`);
      fetchUsers();
    } catch {}
  };

  const deleteUser = async (id, name) => {
    if (id === currentUser.id) return toast.error('You cannot delete yourself');
    if (!window.confirm(`Are you sure you want to delete "${name}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/users/${id}`);
      toast.success('User deleted');
      fetchUsers();
    } catch {}
  };

  const columns = [
    {
      id: 'name', label: 'User',
      render: (v, row) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Avatar sx={{ width: 32, height: 32, fontSize: 13, bgcolor: roleColors[row.role] ? `${roleColors[row.role]}.light` : 'grey.300' }}>
            {v?.charAt(0)?.toUpperCase()}
          </Avatar>
          <Box>
            <div style={{ fontWeight: 600, fontSize: 13 }}>{v}</div>
            <div style={{ fontSize: 11, color: '#888' }}>{row.email}</div>
          </Box>
        </Box>
      ),
    },
    {
      id: 'role', label: 'Role',
      render: v => (
        <Chip
          label={roleLabels[v] || v}
          size="small"
          color={roleColors[v] || 'default'}
          sx={{ fontWeight: 600, fontSize: 11 }}
        />
      ),
    },
    { id: 'phone', label: 'Phone', render: v => v || '—' },
    { id: 'department', label: 'Department', render: v => v || '—' },
    {
      id: 'is_active', label: 'Active',
      render: (v, row) => (
        <Tooltip title={row.id === currentUser.id ? 'Cannot change your own status' : (v ? 'Deactivate' : 'Activate')}>
          <span>
            <Switch
              checked={Boolean(v)}
              onChange={() => toggleStatus(row.id, v)}
              size="small" color="success"
              disabled={row.id === currentUser.id}
            />
          </span>
        </Tooltip>
      ),
    },
    { id: 'created_at', label: 'Joined', render: v => format(new Date(v), 'dd MMM yyyy') },
    {
      id: 'actions', label: '',
      render: (_, row) => (
        <Tooltip title={row.id === currentUser.id ? 'Cannot delete yourself' : 'Delete User'}>
          <span>
            <IconButton
              size="small" color="error"
              disabled={row.id === currentUser.id}
              onClick={() => deleteUser(row.id, row.name)}
            >
              <Delete fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
      ),
    },
  ];

  return (
    <Box className="page-container">
      <PageHeader
        title="User Management"
        subtitle={`${users.length} registered users`}
        breadcrumbs={[{ label: 'Dashboard', path: '/dashboard' }, { label: 'User Management' }]}
      />
      <DataTable columns={columns} rows={users} loading={loading} />
    </Box>
  );
}

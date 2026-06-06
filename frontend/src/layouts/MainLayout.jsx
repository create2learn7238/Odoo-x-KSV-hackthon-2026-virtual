import React, { useState, useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  Box, Drawer, AppBar, Toolbar, Typography, IconButton, List,
  ListItemButton, ListItemIcon, ListItemText, Avatar, Menu, MenuItem,
  Badge, Divider, Collapse, useMediaQuery, useTheme, Chip
} from '@mui/material';
import {
  Menu as MenuIcon, Dashboard, Business, Assignment, ShoppingCart,
  Receipt, Timeline, BarChart, People, Notifications, AccountCircle,
  Logout, ChevronRight, ExpandLess, ExpandMore, Close, CheckCircle
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import { initSocket, disconnectSocket } from '../services/socket';
import api from '../services/api';
import toast from 'react-hot-toast';

const DRAWER_WIDTH = 260;

const navItems = [
  { label: 'Dashboard', icon: <Dashboard />, path: '/dashboard' },
  { label: 'Vendors', icon: <Business />, path: '/vendors', roles: ['admin', 'procurement_officer', 'manager'] },
  {
    label: 'Procurement', icon: <Assignment />,
    roles: ['admin', 'procurement_officer', 'manager', 'vendor'],
    children: [
      { label: 'RFQs', path: '/rfqs' },
      { label: 'Quotations', path: '/quotations' },
      { label: 'Approvals', path: '/approvals' },
    ],
  },
  { label: 'Purchase Orders', icon: <ShoppingCart />, path: '/purchase-orders' },
  { label: 'Invoices', icon: <Receipt />, path: '/invoices' },
  { label: 'Activity Logs', icon: <Timeline />, path: '/logs', roles: ['admin', 'manager'] },
  { label: 'Reports', icon: <BarChart />, path: '/reports' },
  { label: 'User Management', icon: <People />, path: '/admin/users', roles: ['admin'] },
];

const roleColors = { admin: 'error', procurement_officer: 'primary', manager: 'warning', vendor: 'success' };
const roleLabels = { admin: 'Admin', procurement_officer: 'Procurement', manager: 'Manager', vendor: 'Vendor' };

export default function MainLayout() {
  const { user, logout, hasRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileMenu, setProfileMenu] = useState(null);
  const [notifMenu, setNotifMenu] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [openSubmenus, setOpenSubmenus] = useState({ Procurement: true });

  useEffect(() => {
    fetchNotifications();
    const socket = initSocket(user?.id);
    socket.on('notification', (data) => {
      toast(data.message || data.title, { icon: '🔔' });
      fetchNotifications();
    });
    return () => disconnectSocket();
  }, [user]);

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unread_count || 0);
    } catch {}
  };

  const markRead = async (id) => {
    await api.put(`/notifications/${id}/read`);
    fetchNotifications();
  };

  const handleLogout = () => { logout(); navigate('/login'); };
  const toggleSubmenu = (label) => setOpenSubmenus(p => ({ ...p, [label]: !p[label] }));
  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/');

  const go = (path) => { navigate(path); if (isMobile) setMobileOpen(false); };

  const NavContent = () => (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Logo */}
      <Box sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 1.5, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
        <Box sx={{ background: 'white', borderRadius: 2, p: 0.8, display: 'flex' }}>
          <Business sx={{ color: 'primary.main', fontSize: 22 }} />
        </Box>
        <Box>
          <Typography variant="subtitle1" fontWeight={800} color="white" lineHeight={1.2}>VendorBridge</Typography>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)' }}>ERP Platform</Typography>
        </Box>
        {isMobile && (
          <IconButton onClick={() => setMobileOpen(false)} sx={{ ml: 'auto', color: 'white' }}>
            <Close />
          </IconButton>
        )}
      </Box>

      {/* User Info */}
      <Box sx={{ p: 2, mx: 1.5, my: 1.5, background: 'rgba(255,255,255,0.08)', borderRadius: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Avatar sx={{ bgcolor: 'rgba(255,255,255,0.2)', width: 36, height: 36, fontSize: 14, fontWeight: 700 }}>
            {user?.name?.charAt(0).toUpperCase()}
          </Avatar>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="body2" fontWeight={600} color="white" noWrap>{user?.name}</Typography>
            <Chip
              label={roleLabels[user?.role] || user?.role}
              size="small"
              color={roleColors[user?.role] || 'default'}
              sx={{ height: 18, fontSize: 10 }}
            />
          </Box>
        </Box>
      </Box>

      {/* Navigation */}
      <List sx={{ flex: 1, overflow: 'auto', px: 1.5 }} disablePadding>
        {navItems.map((item) => {
          if (item.roles && !hasRole(...item.roles)) return null;

          if (item.children) {
            return (
              <React.Fragment key={item.label}>
                <ListItemButton
                  onClick={() => toggleSubmenu(item.label)}
                  sx={{ borderRadius: 2, mb: 0.5, color: 'rgba(255,255,255,0.8)', '&:hover': { background: 'rgba(255,255,255,0.1)' } }}
                >
                  <ListItemIcon sx={{ color: 'inherit', minWidth: 36 }}>{item.icon}</ListItemIcon>
                  <ListItemText primary={item.label} />
                  {openSubmenus[item.label] ? <ExpandLess sx={{ fontSize: 18 }} /> : <ExpandMore sx={{ fontSize: 18 }} />}
                </ListItemButton>
                <Collapse in={openSubmenus[item.label]}>
                  <List disablePadding sx={{ pl: 2 }}>
                    {item.children.map((child) => (
                      <ListItemButton
                        key={child.path}
                        onClick={() => go(child.path)}
                        sx={{
                          borderRadius: 2, mb: 0.3,
                          color: isActive(child.path) ? 'white' : 'rgba(255,255,255,0.65)',
                          background: isActive(child.path) ? 'rgba(255,255,255,0.18)' : 'transparent',
                          '&:hover': { background: 'rgba(255,255,255,0.1)' },
                        }}
                      >
                        <ListItemIcon sx={{ minWidth: 24, color: 'inherit' }}>
                          <ChevronRight sx={{ fontSize: 16 }} />
                        </ListItemIcon>
                        <ListItemText
                          primary={child.label}
                          primaryTypographyProps={{ fontSize: 13, fontWeight: isActive(child.path) ? 600 : 400 }}
                        />
                      </ListItemButton>
                    ))}
                  </List>
                </Collapse>
              </React.Fragment>
            );
          }

          return (
            <ListItemButton
              key={item.label}
              onClick={() => go(item.path)}
              sx={{
                borderRadius: 2, mb: 0.5,
                color: isActive(item.path) ? 'white' : 'rgba(255,255,255,0.75)',
                background: isActive(item.path) ? 'rgba(255,255,255,0.18)' : 'transparent',
                '&:hover': { background: 'rgba(255,255,255,0.1)' },
              }}
            >
              <ListItemIcon sx={{ color: 'inherit', minWidth: 36 }}>{item.icon}</ListItemIcon>
              <ListItemText
                primary={item.label}
                primaryTypographyProps={{ fontSize: 14, fontWeight: isActive(item.path) ? 600 : 400 }}
              />
            </ListItemButton>
          );
        })}
      </List>

      <Divider sx={{ borderColor: 'rgba(255,255,255,0.1)' }} />
      <Box sx={{ p: 1.5 }}>
        <ListItemButton
          onClick={handleLogout}
          sx={{ borderRadius: 2, color: 'rgba(255,255,255,0.7)', '&:hover': { background: 'rgba(255,0,0,0.15)', color: '#ff8a80' } }}
        >
          <ListItemIcon sx={{ color: 'inherit', minWidth: 36 }}><Logout /></ListItemIcon>
          <ListItemText primary="Logout" primaryTypographyProps={{ fontSize: 14 }} />
        </ListItemButton>
      </Box>
    </Box>
  );

  const pageTitle = location.pathname
    .split('/').filter(Boolean)[0]?.replace(/-/g, ' ')
    .replace(/\b\w/g, l => l.toUpperCase()) || 'Dashboard';

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      {/* Sidebar */}
      <Box component="nav" sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}>
        <Drawer
          variant="temporary" open={mobileOpen} onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{ display: { xs: 'block', md: 'none' }, '& .MuiDrawer-paper': { width: DRAWER_WIDTH, background: 'linear-gradient(180deg, #1565C0 0%, #0D47A1 100%)', border: 'none' } }}
        >
          <NavContent />
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{ display: { xs: 'none', md: 'block' }, '& .MuiDrawer-paper': { width: DRAWER_WIDTH, background: 'linear-gradient(180deg, #1565C0 0%, #0D47A1 100%)', border: 'none', overflowX: 'hidden' } }}
        >
          <NavContent />
        </Drawer>
      </Box>

      {/* Main Content */}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {/* AppBar */}
        <AppBar position="sticky" elevation={0} sx={{ background: 'white', borderBottom: '1px solid #e8ecf0', color: '#333' }}>
          <Toolbar>
            <IconButton edge="start" onClick={() => setMobileOpen(true)} sx={{ mr: 1, display: { md: 'none' } }}>
              <MenuIcon />
            </IconButton>
            <Typography variant="h6" fontWeight={600} sx={{ flex: 1 }}>{pageTitle}</Typography>

            {/* Notifications */}
            <IconButton onClick={(e) => setNotifMenu(e.currentTarget)}>
              <Badge badgeContent={unreadCount} color="error"><Notifications /></Badge>
            </IconButton>
            <Menu
              anchorEl={notifMenu} open={Boolean(notifMenu)} onClose={() => setNotifMenu(null)}
              PaperProps={{ sx: { width: 360, maxHeight: 480, mt: 1 } }}
            >
              <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #eee' }}>
                <Typography fontWeight={600}>Notifications</Typography>
                {unreadCount > 0 && <Chip label={`${unreadCount} new`} size="small" color="error" />}
              </Box>
              {notifications.length === 0 ? (
                <Box sx={{ p: 3, textAlign: 'center', color: 'text.secondary' }}>
                  <Typography variant="body2">No notifications</Typography>
                </Box>
              ) : (
                notifications.slice(0, 8).map((n) => (
                  <MenuItem
                    key={n.id}
                    onClick={() => { markRead(n.id); if (n.link) navigate(n.link); setNotifMenu(null); }}
                    sx={{ py: 1.5, px: 2, background: n.is_read ? 'transparent' : 'rgba(21,101,192,0.05)', borderBottom: '1px solid #f5f5f5', whiteSpace: 'normal' }}
                  >
                    <Box>
                      <Typography variant="body2" fontWeight={n.is_read ? 400 : 600}>{n.title}</Typography>
                      <Typography variant="caption" color="text.secondary">{n.message}</Typography>
                    </Box>
                  </MenuItem>
                ))
              )}
            </Menu>

            {/* Profile */}
            <IconButton onClick={(e) => setProfileMenu(e.currentTarget)} sx={{ ml: 1 }}>
              <Avatar sx={{ bgcolor: 'primary.main', width: 34, height: 34, fontSize: 14, fontWeight: 700 }}>
                {user?.name?.charAt(0).toUpperCase()}
              </Avatar>
            </IconButton>
            <Menu anchorEl={profileMenu} open={Boolean(profileMenu)} onClose={() => setProfileMenu(null)} sx={{ mt: 1 }}>
              <Box sx={{ px: 2, py: 1, borderBottom: '1px solid #eee' }}>
                <Typography fontWeight={600}>{user?.name}</Typography>
                <Typography variant="caption" color="text.secondary">{user?.email}</Typography>
              </Box>
              <MenuItem onClick={() => { navigate('/profile'); setProfileMenu(null); }}>
                <AccountCircle sx={{ mr: 1.5, fontSize: 18 }} /> Profile
              </MenuItem>
              <MenuItem onClick={handleLogout} sx={{ color: 'error.main' }}>
                <Logout sx={{ mr: 1.5, fontSize: 18 }} /> Logout
              </MenuItem>
            </Menu>
          </Toolbar>
        </AppBar>

        {/* Page Content */}
        <Box sx={{ flex: 1, overflow: 'auto', background: '#F5F7FA' }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}

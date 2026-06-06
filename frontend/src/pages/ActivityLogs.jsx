import React, { useState, useEffect } from 'react';
import { Box, Card, CardContent, TextField, MenuItem, Avatar, Typography, Chip } from '@mui/material';
import api from '../services/api';
import PageHeader from '../components/PageHeader';
import { format } from 'date-fns';

const entityColors = {
  rfq: 'primary', quotation: 'secondary', approval: 'warning',
  purchase_order: 'success', invoice: 'info', user: 'default', vendor: 'error',
};

const actionIcon = {
  'Created RFQ': '📋', 'Submitted quotation': '📄', 'Created vendor': '🏢',
  'Generated invoice': '🧾', 'Logged in': '🔑', 'Registered': '👤',
  'approved approval': '✅', 'rejected approval': '❌', 'Created PO': '📦',
  'Sent invoice via email': '📧', 'Updated vendor': '✏️', 'Deleted vendor': '🗑️',
  'Initiated Approval': '⏳', 'Updated RFQ': '📝',
};

const parseMetadata = (metadata) => {
  if (!metadata) return {};
  if (typeof metadata === 'object') return metadata;
  try { return JSON.parse(metadata); } catch { return {}; }
};

const formatMetadata = (metadata) => {
  const parsed = parseMetadata(metadata);
  const entries = Object.entries(parsed);
  if (entries.length === 0) return '';
  return entries.map(([k, v]) => `${k}: ${v}`).join(' · ');
};

export default function ActivityLogs() {
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [entityType, setEntityType] = useState('');
  const [page, setPage] = useState(0);

  useEffect(() => { fetchLogs(); }, [entityType, page]);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await api.get('/logs', {
        params: { entity_type: entityType || undefined, page: page + 1, limit: 50 },
      });
      setLogs(res.data.logs || []);
      setTotal(res.data.total || 0);
    } catch (err) {
      console.error('Failed to fetch logs:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box className="page-container">
      <PageHeader
        title="Activity Logs"
        subtitle={`${total} audit log entries`}
        breadcrumbs={[{ label: 'Dashboard', path: '/dashboard' }, { label: 'Activity Logs' }]}
      />

      <Box sx={{ mb: 3 }}>
        <TextField
          select size="small" value={entityType}
          onChange={e => { setEntityType(e.target.value); setPage(0); }}
          sx={{ minWidth: 200 }} label="Filter by Entity"
        >
          <MenuItem value="">All Activities</MenuItem>
          {['rfq', 'quotation', 'approval', 'purchase_order', 'invoice', 'vendor', 'user'].map(t => (
            <MenuItem key={t} value={t}>
              {t.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
            </MenuItem>
          ))}
        </TextField>
      </Box>

      <Card>
        <CardContent>
          {loading ? (
            <Typography color="text.secondary" sx={{ p: 4, textAlign: 'center' }}>Loading logs...</Typography>
          ) : logs.length === 0 ? (
            <Typography color="text.secondary" sx={{ p: 4, textAlign: 'center' }}>No activity logs found</Typography>
          ) : logs.map((log, i) => {
            const meta = formatMetadata(log.metadata);
            return (
              <Box key={log.id} sx={{ display: 'flex', gap: 2, py: 1.5, borderBottom: i < logs.length - 1 ? '1px solid #f5f5f5' : 'none', alignItems: 'flex-start' }}>
                <Avatar sx={{ width: 36, height: 36, bgcolor: 'primary.light', fontSize: 16, flexShrink: 0 }}>
                  {actionIcon[log.action] || '🔔'}
                </Avatar>
                <Box sx={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                    <Typography variant="body2" fontWeight={600}>{log.user_name || 'System'}</Typography>
                    {log.user_role && (
                      <Typography variant="caption" color="text.secondary">
                        [{log.user_role.replace('_', ' ')}]
                      </Typography>
                    )}
                    <Typography variant="body2">{log.action}</Typography>
                    {log.entity_type && (
                      <Chip
                        label={log.entity_type.replace('_', ' ')}
                        size="small"
                        color={entityColors[log.entity_type] || 'default'}
                        sx={{ fontSize: 10, height: 20 }}
                      />
                    )}
                  </Box>
                  {meta && (
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.3 }}>
                      {meta}
                    </Typography>
                  )}
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
                  {format(new Date(log.created_at), 'dd MMM, HH:mm')}
                </Typography>
              </Box>
            );
          })}
        </CardContent>
      </Card>

      {total > 50 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 2, mt: 3 }}>
          <button disabled={page === 0} onClick={() => setPage(p => p - 1)}
            style={{ padding: '8px 20px', cursor: page === 0 ? 'not-allowed' : 'pointer', borderRadius: 6, border: '1px solid #ccc' }}>
            ← Previous
          </button>
          <Typography variant="body2">Page {page + 1} of {Math.ceil(total / 50)}</Typography>
          <button disabled={(page + 1) * 50 >= total} onClick={() => setPage(p => p + 1)}
            style={{ padding: '8px 20px', cursor: (page + 1) * 50 >= total ? 'not-allowed' : 'pointer', borderRadius: 6, border: '1px solid #ccc' }}>
            Next →
          </button>
        </Box>
      )}
    </Box>
  );
}

import React from 'react';
import { Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, CircularProgress, Box, Typography, TablePagination } from '@mui/material';
import InboxIcon from '@mui/icons-material/Inbox';

export default function DataTable({ columns, rows, loading, page, rowsPerPage, totalCount, onPageChange, onRowsPerPageChange, onRowClick }) {
  if (loading) return <Box display="flex" justifyContent="center" p={6}><CircularProgress /></Box>;

  return (
    <Paper sx={{ borderRadius: 2, overflow: 'hidden' }}>
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ background: '#F5F7FA' }}>
              {columns.map((col) => (
                <TableCell key={col.id} sx={{ fontWeight: 700, fontSize: 12, color: '#555', textTransform: 'uppercase', letterSpacing: 0.5, py: 1.5, whiteSpace: 'nowrap' }}>{col.label}</TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} sx={{ py: 6, textAlign: 'center' }}>
                  <InboxIcon sx={{ fontSize: 48, color: '#ccc', mb: 1, display: 'block', mx: 'auto' }} />
                  <Typography color="text.secondary">No records found</Typography>
                </TableCell>
              </TableRow>
            ) : rows.map((row, i) => (
              <TableRow key={row.id || i} hover onClick={() => onRowClick?.(row)}
                sx={{ cursor: onRowClick ? 'pointer' : 'default', '&:last-child td': { border: 0 } }}>
                {columns.map((col) => (
                  <TableCell key={col.id} sx={{ fontSize: 13, py: 1.5 }}>
                    {col.render ? col.render(row[col.id], row) : (row[col.id] ?? '—')}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      {totalCount !== undefined && (
        <TablePagination component="div" count={totalCount} page={page} rowsPerPage={rowsPerPage}
          onPageChange={onPageChange} onRowsPerPageChange={onRowsPerPageChange}
          rowsPerPageOptions={[10, 20, 50]} />
      )}
    </Paper>
  );
}

import React, { useState, useEffect } from 'react';
import {
  Container,
  Grid,
  Paper,
  Typography,
  Box,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
} from '@mui/material';
import {
  CheckCircle as CheckCircleIcon,
  Pending as PendingIcon,
  CloudDone as CloudDoneIcon,
  Storage as StorageIcon,
} from '@mui/icons-material';
import { useSnackbar } from 'notistack';
import { format } from 'date-fns';
import api from '../../services/api';

function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const { enqueueSnackbar } = useSnackbar();

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      const response = await api.get('/dashboard/stats');
      setStats(response.data);
    } catch (error) {
      enqueueSnackbar('Failed to load dashboard stats', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  if (loading || !stats) {
    return <Typography>Loading...</Typography>;
  }

  const statCards = [
    {
      title: 'Total Test Cases',
      value: stats.totalTestCases,
      icon: <StorageIcon fontSize="large" />,
      color: '#1976d2',
    },
    {
      title: 'Draft Cases',
      value: stats.statusBreakdown?.draft || 0,
      icon: <PendingIcon fontSize="large" />,
      color: '#ff9800',
    },
    {
      title: 'Approved Cases',
      value: stats.statusBreakdown?.approved || 0,
      icon: <CheckCircleIcon fontSize="large" />,
      color: '#4caf50',
    },
    {
      title: 'Pushed to TestRail',
      value: stats.statusBreakdown?.pushed || 0,
      icon: <CloudDoneIcon fontSize="large" />,
      color: '#9c27b0',
    },
  ];

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" gutterBottom>
        Dashboard
      </Typography>

      <Grid container spacing={3} sx={{ mb: 3 }}>
        {statCards.map((card, index) => (
          <Grid item xs={12} sm={6} md={3} key={index}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                  <Box sx={{ color: card.color, mr: 2 }}>{card.icon}</Box>
                  <Typography variant="h4">{card.value}</Typography>
                </Box>
                <Typography variant="body2" color="text.secondary">
                  {card.title}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>
          Recent Sessions
        </Typography>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Filename</TableCell>
                <TableCell>Test Cases</TableCell>
                <TableCell>Date</TableCell>
                <TableCell>Session ID</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {stats.recentSessions.length > 0 ? (
                stats.recentSessions.map((session) => (
                  <TableRow key={session.session_id}>
                    <TableCell>{session.filename}</TableCell>
                    <TableCell>
                      <Chip label={session.test_case_count} size="small" color="primary" />
                    </TableCell>
                    <TableCell>
                      {format(new Date(session.created_at), 'MMM dd, yyyy HH:mm')}
                    </TableCell>
                    <TableCell>
                      <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
                        {session.session_id.substring(0, 8)}...
                      </Typography>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={4} align="center">
                    <Typography color="text.secondary">No sessions yet</Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Grid container spacing={3} sx={{ mt: 2 }}>
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              TestRail Integration
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Synced Projects: {stats.syncedProjects}
            </Typography>
          </Paper>
        </Grid>
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Quick Actions
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Generate new test cases or review existing ones
            </Typography>
          </Paper>
        </Grid>
      </Grid>
    </Container>
  );
}

export default Dashboard;

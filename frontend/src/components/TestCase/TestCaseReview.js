import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  Button,
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  IconButton,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Checkbox,
  Grid,
  Alert,
} from '@mui/material';
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  CloudUpload as CloudUploadIcon,
  FileDownload as FileDownloadIcon,
  Add as AddIcon,
  CheckCircle as CheckCircleIcon,
} from '@mui/icons-material';
import { useSnackbar } from 'notistack';
import api from '../../services/api';

function TestCaseReview() {
  const { sessionId } = useParams();
  const { enqueueSnackbar } = useSnackbar();

  const [testCases, setTestCases] = useState([]);
  const [filteredCases, setFilteredCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [selected, setSelected] = useState([]);
  
  // Filters
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');

  // Edit dialog
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingCase, setEditingCase] = useState(null);

  // Push dialog
  const [pushDialogOpen, setPushDialogOpen] = useState(false);
  const [selectedSection, setSelectedSection] = useState('');
  const [sections, setSections] = useState([]);

  useEffect(() => {
    fetchTestCases();
    fetchSections();
  }, [sessionId]);

  useEffect(() => {
    applyFilters();
  }, [testCases, statusFilter, priorityFilter, typeFilter]);

  const fetchTestCases = async () => {
    try {
      const response = await api.get(`/test-cases/${sessionId}`);
      setTestCases(response.data.testCases);
    } catch (error) {
      enqueueSnackbar('Failed to load test cases', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const fetchSections = async () => {
    try {
      const response = await api.get('/testrail/projects');
      const projects = response.data.projects;
      if (projects.length > 0) {
        const sectionsResponse = await api.get(`/testrail/projects/${projects[0].project_id}/modules`);
        setSections(sectionsResponse.data.modules);
      }
    } catch (error) {
      console.error('Failed to fetch sections:', error);
    }
  };

  const applyFilters = () => {
    let filtered = [...testCases];

    if (statusFilter !== 'all') {
      filtered = filtered.filter((tc) => tc.status === statusFilter);
    }

    if (priorityFilter !== 'all') {
      filtered = filtered.filter((tc) => tc.priority === priorityFilter);
    }

    if (typeFilter !== 'all') {
      filtered = filtered.filter((tc) => tc.type === typeFilter);
    }

    setFilteredCases(filtered);
  };

  const handleSelectAllClick = (event) => {
    if (event.target.checked) {
      const newSelected = filteredCases.map((tc) => tc.id);
      setSelected(newSelected);
    } else {
      setSelected([]);
    }
  };

  const handleSelectClick = (id) => {
    const selectedIndex = selected.indexOf(id);
    let newSelected = [];

    if (selectedIndex === -1) {
      newSelected = newSelected.concat(selected, id);
    } else if (selectedIndex === 0) {
      newSelected = newSelected.concat(selected.slice(1));
    } else if (selectedIndex === selected.length - 1) {
      newSelected = newSelected.concat(selected.slice(0, -1));
    } else if (selectedIndex > 0) {
      newSelected = newSelected.concat(
        selected.slice(0, selectedIndex),
        selected.slice(selectedIndex + 1)
      );
    }

    setSelected(newSelected);
  };

  const handleEdit = (testCase) => {
    setEditingCase({ ...testCase });
    setEditDialogOpen(true);
  };

  const handleSaveEdit = async () => {
    try {
      await api.put(`/test-cases/${editingCase.id}`, editingCase);
      enqueueSnackbar('Test case updated successfully', { variant: 'success' });
      setEditDialogOpen(false);
      fetchTestCases();
    } catch (error) {
      enqueueSnackbar('Failed to update test case', { variant: 'error' });
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this test case?')) {
      return;
    }

    try {
      await api.delete(`/test-cases/${id}`);
      enqueueSnackbar('Test case deleted successfully', { variant: 'success' });
      fetchTestCases();
    } catch (error) {
      enqueueSnackbar('Failed to delete test case', { variant: 'error' });
    }
  };

  const handleApprove = async () => {
    if (selected.length === 0) {
      enqueueSnackbar('Please select test cases to approve', { variant: 'warning' });
      return;
    }

    try {
      await api.post('/test-cases/approve', { testCaseIds: selected });
      enqueueSnackbar(`${selected.length} test cases approved`, { variant: 'success' });
      setSelected([]);
      fetchTestCases();
    } catch (error) {
      enqueueSnackbar('Failed to approve test cases', { variant: 'error' });
    }
  };

  const handlePushToTestRail = async () => {
    if (!selectedSection) {
      enqueueSnackbar('Please select a section', { variant: 'warning' });
      return;
    }

    try {
      const response = await api.post('/test-cases/push-to-testrail', {
        sessionId,
        sectionId: selectedSection,
      });

      enqueueSnackbar(
        `Successfully pushed ${response.data.successful} test cases to TestRail`,
        { variant: 'success' }
      );

      if (response.data.errors.length > 0) {
        enqueueSnackbar(`${response.data.failed} test cases failed`, { variant: 'warning' });
      }

      setPushDialogOpen(false);
      fetchTestCases();
    } catch (error) {
      enqueueSnackbar('Failed to push test cases to TestRail', { variant: 'error' });
    }
  };

  const handleExport = async (format) => {
    try {
      const response = await api.get(`/test-cases/export/${format}/${sessionId}`, {
        responseType: 'blob',
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `test-cases-${sessionId}.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();

      enqueueSnackbar(`Exported to ${format.toUpperCase()}`, { variant: 'success' });
    } catch (error) {
      enqueueSnackbar('Failed to export test cases', { variant: 'error' });
    }
  };

  const getPriorityColor = (priority) => {
    const colors = {
      High: 'error',
      Medium: 'warning',
      Low: 'success',
    };
    return colors[priority] || 'default';
  };

  const getStatusColor = (status) => {
    const colors = {
      draft: 'default',
      approved: 'success',
      pushed: 'primary',
    };
    return colors[status] || 'default';
  };

  if (loading) {
    return <Typography>Loading...</Typography>;
  }

  return (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Review Test Cases</Typography>
        <Box>
          <Button
            variant="outlined"
            startIcon={<FileDownloadIcon />}
            onClick={() => handleExport('excel')}
            sx={{ mr: 1 }}
          >
            Export Excel
          </Button>
          <Button
            variant="outlined"
            startIcon={<FileDownloadIcon />}
            onClick={() => handleExport('csv')}
            sx={{ mr: 1 }}
          >
            Export CSV
          </Button>
          <Button
            variant="contained"
            color="success"
            startIcon={<CheckCircleIcon />}
            onClick={handleApprove}
            disabled={selected.length === 0}
            sx={{ mr: 1 }}
          >
            Approve Selected ({selected.length})
          </Button>
          <Button
            variant="contained"
            startIcon={<CloudUploadIcon />}
            onClick={() => setPushDialogOpen(true)}
          >
            Push to TestRail
          </Button>
        </Box>
      </Box>

      {/* Filters */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={4}>
            <FormControl fullWidth size="small">
              <InputLabel>Status</InputLabel>
              <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} label="Status">
                <MenuItem value="all">All Status</MenuItem>
                <MenuItem value="draft">Draft</MenuItem>
                <MenuItem value="approved">Approved</MenuItem>
                <MenuItem value="pushed">Pushed</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={4}>
            <FormControl fullWidth size="small">
              <InputLabel>Priority</InputLabel>
              <Select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} label="Priority">
                <MenuItem value="all">All Priorities</MenuItem>
                <MenuItem value="High">High</MenuItem>
                <MenuItem value="Medium">Medium</MenuItem>
                <MenuItem value="Low">Low</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={4}>
            <FormControl fullWidth size="small">
              <InputLabel>Type</InputLabel>
              <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} label="Type">
                <MenuItem value="all">All Types</MenuItem>
                <MenuItem value="Functional">Functional</MenuItem>
                <MenuItem value="Integration">Integration</MenuItem>
                <MenuItem value="Edge">Edge</MenuItem>
                <MenuItem value="Compliance">Compliance</MenuItem>
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </Paper>

      <Alert severity="info" sx={{ mb: 2 }}>
        Total: {filteredCases.length} test cases | Selected: {selected.length}
      </Alert>

      {/* Table */}
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell padding="checkbox">
                <Checkbox
                  indeterminate={selected.length > 0 && selected.length < filteredCases.length}
                  checked={filteredCases.length > 0 && selected.length === filteredCases.length}
                  onChange={handleSelectAllClick}
                />
              </TableCell>
              <TableCell>Title</TableCell>
              <TableCell>Priority</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>Module</TableCell>
              <TableCell>Risk Score</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredCases
              .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
              .map((testCase) => {
                const isSelected = selected.indexOf(testCase.id) !== -1;

                return (
                  <TableRow key={testCase.id} selected={isSelected}>
                    <TableCell padding="checkbox">
                      <Checkbox
                        checked={isSelected}
                        onChange={() => handleSelectClick(testCase.id)}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ maxWidth: 400 }}>
                        {testCase.title}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip label={testCase.priority} size="small" color={getPriorityColor(testCase.priority)} />
                    </TableCell>
                    <TableCell>{testCase.type}</TableCell>
                    <TableCell>{testCase.module}</TableCell>
                    <TableCell>
                      <Chip label={testCase.risk_score?.toFixed(2)} size="small" />
                    </TableCell>
                    <TableCell>
                      <Chip label={testCase.status} size="small" color={getStatusColor(testCase.status)} />
                    </TableCell>
                    <TableCell>
                      <IconButton size="small" onClick={() => handleEdit(testCase)}>
                        <EditIcon fontSize="small" />
                      </IconButton>
                      <IconButton size="small" onClick={() => handleDelete(testCase.id)} color="error">
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                );
              })}
          </TableBody>
        </Table>
        <TablePagination
          component="div"
          count={filteredCases.length}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={(e, newPage) => setPage(newPage)}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
        />
      </TableContainer>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Edit Test Case</DialogTitle>
        <DialogContent>
          {editingCase && (
            <Box sx={{ pt: 2 }}>
              <TextField
                fullWidth
                label="Title"
                value={editingCase.title}
                onChange={(e) => setEditingCase({ ...editingCase, title: e.target.value })}
                sx={{ mb: 2 }}
              />
              <TextField
                fullWidth
                multiline
                rows={3}
                label="Description"
                value={editingCase.description}
                onChange={(e) => setEditingCase({ ...editingCase, description: e.target.value })}
                sx={{ mb: 2 }}
              />
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <FormControl fullWidth>
                    <InputLabel>Priority</InputLabel>
                    <Select
                      value={editingCase.priority}
                      onChange={(e) => setEditingCase({ ...editingCase, priority: e.target.value })}
                      label="Priority"
                    >
                      <MenuItem value="High">High</MenuItem>
                      <MenuItem value="Medium">Medium</MenuItem>
                      <MenuItem value="Low">Low</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={6}>
                  <FormControl fullWidth>
                    <InputLabel>Type</InputLabel>
                    <Select
                      value={editingCase.type}
                      onChange={(e) => setEditingCase({ ...editingCase, type: e.target.value })}
                      label="Type"
                    >
                      <MenuItem value="Functional">Functional</MenuItem>
                      <MenuItem value="Integration">Integration</MenuItem>
                      <MenuItem value="Edge">Edge</MenuItem>
                      <MenuItem value="Compliance">Compliance</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
              </Grid>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleSaveEdit} variant="contained">
            Save Changes
          </Button>
        </DialogActions>
      </Dialog>

      {/* Push to TestRail Dialog */}
      <Dialog open={pushDialogOpen} onClose={() => setPushDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Push to TestRail</DialogTitle>
        <DialogContent>
          <FormControl fullWidth sx={{ mt: 2 }}>
            <InputLabel>Select Section/Module</InputLabel>
            <Select
              value={selectedSection}
              onChange={(e) => setSelectedSection(e.target.value)}
              label="Select Section/Module"
            >
              {sections.map((section) => (
                <MenuItem key={section.section_id} value={section.section_id}>
                  {'  '.repeat(section.depth)}{section.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <Alert severity="info" sx={{ mt: 2 }}>
            Only approved test cases will be pushed to TestRail
          </Alert>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPushDialogOpen(false)}>Cancel</Button>
          <Button onClick={handlePushToTestRail} variant="contained">
            Push to TestRail
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}

export default TestCaseReview;

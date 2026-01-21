import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  Button,
  Box,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  OutlinedInput,
  LinearProgress,
  Alert,
  Card,
  CardContent,
} from '@mui/material';
import { useDropzone } from 'react-dropzone';
import { CloudUpload as CloudUploadIcon, AutoAwesome as GenerateIcon } from '@mui/icons-material';
import { useSnackbar } from 'notistack';
import api from '../../services/api';

function TestCaseGenerator() {
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();

  const [projects, setProjects] = useState([]);
  const [modules, setModules] = useState([]);
  const [selectedProjects, setSelectedProjects] = useState([]);
  const [selectedModules, setSelectedModules] = useState([]);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  useEffect(() => {
    fetchProjects();
  }, []);

  useEffect(() => {
    if (selectedProjects.length > 0) {
      fetchModules();
    } else {
      setModules([]);
      setSelectedModules([]);
    }
  }, [selectedProjects]);

  const fetchProjects = async () => {
    try {
      const response = await api.get('/testrail/projects');
      setProjects(response.data.projects);
    } catch (error) {
      enqueueSnackbar('Failed to load projects', { variant: 'error' });
    }
  };

  const fetchModules = async () => {
    try {
      const allModules = [];
      for (const projectId of selectedProjects) {
        const response = await api.get(`/testrail/projects/${projectId}/modules`);
        allModules.push(...response.data.modules);
      }
      setModules(allModules);
    } catch (error) {
      enqueueSnackbar('Failed to load modules', { variant: 'error' });
    }
  };

  const onDrop = async (acceptedFiles) => {
    const file = acceptedFiles[0];
    if (!file) return;

    // Check file size (50MB max)
    if (file.size > 50 * 1024 * 1024) {
      enqueueSnackbar('File size exceeds 50MB limit', { variant: 'error' });
      return;
    }

    setUploadedFile(file);
    setUploading(true);
    setUploadProgress(0);

    const formData = new FormData();
    formData.append('document', file);

    try {
      const response = await api.post('/generate/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadProgress(percentCompleted);
        },
      });

      setSessionId(response.data.sessionId);
      enqueueSnackbar('Document uploaded successfully', { variant: 'success' });
    } catch (error) {
      enqueueSnackbar('Failed to upload document', { variant: 'error' });
      setUploadedFile(null);
    } finally {
      setUploading(false);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'application/msword': ['.doc'],
      'text/plain': ['.txt'],
      'application/vnd.ms-excel': ['.xls'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
    },
    maxFiles: 1,
    disabled: uploading || generating,
  });

  const handleGenerate = async () => {
    if (!sessionId) {
      enqueueSnackbar('Please upload a document first', { variant: 'warning' });
      return;
    }

    if (selectedModules.length === 0) {
      enqueueSnackbar('Please select at least one affected module', { variant: 'warning' });
      return;
    }

    setGenerating(true);

    try {
      const response = await api.post('/generate/process', {
        sessionId,
        affectedModules: selectedModules,
        projectIds: selectedProjects,
      });

      enqueueSnackbar(
        `Successfully generated ${response.data.count} test cases`,
        { variant: 'success' }
      );

      // Navigate to review page
      navigate(`/review/${sessionId}`);
    } catch (error) {
      enqueueSnackbar(
        error.response?.data?.error || 'Failed to generate test cases',
        { variant: 'error' }
      );
    } finally {
      setGenerating(false);
    }
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" gutterBottom>
        Generate Test Cases
      </Typography>

      <Grid container spacing={3}>
        {/* File Upload */}
        <Grid item xs={12}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              1. Upload Business Scenario Document
            </Typography>
            <Box
              {...getRootProps()}
              sx={{
                border: '2px dashed',
                borderColor: isDragActive ? 'primary.main' : 'grey.400',
                borderRadius: 2,
                p: 4,
                textAlign: 'center',
                cursor: 'pointer',
                backgroundColor: isDragActive ? 'action.hover' : 'background.paper',
                '&:hover': {
                  backgroundColor: 'action.hover',
                },
              }}
            >
              <input {...getInputProps()} />
              <CloudUploadIcon sx={{ fontSize: 60, color: 'primary.main', mb: 2 }} />
              <Typography variant="h6" gutterBottom>
                {isDragActive ? 'Drop file here' : 'Drag & drop file here or click to browse'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Supported formats: PDF, DOCX, DOC, TXT, XLS, XLSX (Max 50MB)
              </Typography>
            </Box>

            {uploading && (
              <Box sx={{ mt: 2 }}>
                <LinearProgress variant="determinate" value={uploadProgress} />
                <Typography variant="caption" color="text.secondary" align="center" display="block">
                  Uploading: {uploadProgress}%
                </Typography>
              </Box>
            )}

            {uploadedFile && !uploading && (
              <Alert severity="success" sx={{ mt: 2 }}>
                <strong>Uploaded:</strong> {uploadedFile.name} ({(uploadedFile.size / 1024 / 1024).toFixed(2)} MB)
              </Alert>
            )}
          </Paper>
        </Grid>

        {/* Project Selection */}
        <Grid item xs={12}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              2. Select Projects
            </Typography>
            <FormControl fullWidth>
              <InputLabel>Projects</InputLabel>
              <Select
                multiple
                value={selectedProjects}
                onChange={(e) => setSelectedProjects(e.target.value)}
                input={<OutlinedInput label="Projects" />}
                renderValue={(selected) => (
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                    {selected.map((value) => {
                      const project = projects.find((p) => p.project_id === value);
                      return <Chip key={value} label={project?.name || value} size="small" />;
                    })}
                  </Box>
                )}
              >
                {projects.map((project) => (
                  <MenuItem key={project.project_id} value={project.project_id}>
                    {project.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Paper>
        </Grid>

        {/* Module Selection */}
        <Grid item xs={12}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              3. Select Affected Modules
            </Typography>
            <FormControl fullWidth>
              <InputLabel>Affected Modules</InputLabel>
              <Select
                multiple
                value={selectedModules}
                onChange={(e) => setSelectedModules(e.target.value)}
                input={<OutlinedInput label="Affected Modules" />}
                renderValue={(selected) => (
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                    {selected.map((value) => {
                      const module = modules.find((m) => m.section_id === value);
                      return <Chip key={value} label={module?.name || value} size="small" />;
                    })}
                  </Box>
                )}
                disabled={modules.length === 0}
              >
                {modules.map((module) => (
                  <MenuItem key={module.section_id} value={module.section_id}>
                    {'  '.repeat(module.depth)}{module.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            {selectedProjects.length === 0 && (
              <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                Please select projects first
              </Typography>
            )}
          </Paper>
        </Grid>

        {/* Generate Button */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h6" gutterBottom>
                  4. Generate Test Cases
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  AI will analyze your document and generate comprehensive test cases based on
                  TestRail context, historical defects, and best practices.
                </Typography>
                <Button
                  variant="contained"
                  size="large"
                  onClick={handleGenerate}
                  disabled={!sessionId || selectedModules.length === 0 || generating}
                  startIcon={generating ? null : <GenerateIcon />}
                  sx={{ minWidth: 200 }}
                >
                  {generating ? 'Generating...' : 'Generate Test Cases'}
                </Button>
                {generating && (
                  <Box sx={{ mt: 2 }}>
                    <LinearProgress />
                    <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                      This may take a few moments...
                    </Typography>
                  </Box>
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Container>
  );
}

export default TestCaseGenerator;

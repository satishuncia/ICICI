import React, { useState, useEffect } from 'react';
import {
  Container,
  Paper,
  Typography,
  TextField,
  Button,
  Box,
  Grid,
  Divider,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  OutlinedInput,
  CircularProgress,
} from '@mui/material';
import {
  CheckCircle as CheckCircleIcon,
  Sync as SyncIcon,
} from '@mui/icons-material';
import { useSnackbar } from 'notistack';
import api from '../../services/api';

function Settings() {
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [testingConnection, setTestingConnection] = useState(false);
  
  // TestRail settings
  const [testrailUrl, setTestrailUrl] = useState('');
  const [testrailUsername, setTestrailUsername] = useState('');
  const [testrailApiKey, setTestrailApiKey] = useState('');
  const [selectedProjects, setSelectedProjects] = useState([]);
  const [availableProjects, setAvailableProjects] = useState([]);
  
  // AI settings
  const [claudeApiKey, setClaudeApiKey] = useState('');
  const [model, setModel] = useState('claude-sonnet-4-20250514');
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(4000);

  const { enqueueSnackbar } = useSnackbar();

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await api.get('/settings');
      const settings = response.data.settings;

      // TestRail settings
      if (settings.testrail) {
        setTestrailUrl(settings.testrail.url || '');
        setTestrailUsername(settings.testrail.username || '');
        setTestrailApiKey(settings.testrail.api_key || '');
        setSelectedProjects(settings.testrail.selected_projects || []);
      }

      // AI settings
      if (settings.ai) {
        setClaudeApiKey(settings.ai.claude_api_key || '');
        setModel(settings.ai.model || 'claude-sonnet-4-20250514');
        setTemperature(settings.ai.temperature || 0.7);
        setMaxTokens(settings.ai.max_tokens || 4000);
      }

      // Fetch available projects
      if (settings.testrail?.url) {
        fetchProjects();
      }
    } catch (error) {
      enqueueSnackbar('Failed to load settings', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const fetchProjects = async () => {
    try {
      const response = await api.get('/testrail/projects');
      setAvailableProjects(response.data.projects);
    } catch (error) {
      console.error('Failed to fetch projects:', error);
    }
  };

  const handleTestConnection = async () => {
    if (!testrailUrl || !testrailUsername || !testrailApiKey) {
      enqueueSnackbar('Please fill in all TestRail credentials', { variant: 'warning' });
      return;
    }

    setTestingConnection(true);
    try {
      const response = await api.post('/settings/testrail/test-connection', {
        url: testrailUrl,
        username: testrailUsername,
        api_key: testrailApiKey,
      });

      if (response.data.success) {
        enqueueSnackbar(`Connection successful! Found ${response.data.projectCount} projects`, {
          variant: 'success',
        });
        fetchProjects();
      }
    } catch (error) {
      enqueueSnackbar(error.response?.data?.error || 'Connection failed', { variant: 'error' });
    } finally {
      setTestingConnection(false);
    }
  };

  const handleSaveTestRail = async () => {
    try {
      await api.put('/settings/testrail', {
        url: testrailUrl,
        username: testrailUsername,
        api_key: testrailApiKey,
        enabled: true,
        selected_projects: selectedProjects,
      });

      enqueueSnackbar('TestRail settings saved successfully', { variant: 'success' });
    } catch (error) {
      enqueueSnackbar('Failed to save TestRail settings', { variant: 'error' });
    }
  };

  const handleSaveAI = async () => {
    try {
      await api.put('/settings/ai', {
        claude_api_key: claudeApiKey,
        model,
        temperature: parseFloat(temperature),
        max_tokens: parseInt(maxTokens),
      });

      enqueueSnackbar('AI settings saved successfully', { variant: 'success' });
    } catch (error) {
      enqueueSnackbar('Failed to save AI settings', { variant: 'error' });
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      await api.post('/testrail/sync');
      enqueueSnackbar('TestRail sync completed successfully', { variant: 'success' });
      fetchProjects();
    } catch (error) {
      enqueueSnackbar('Sync failed: ' + (error.response?.data?.error || 'Unknown error'), {
        variant: 'error',
      });
    } finally {
      setSyncing(false);
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" gutterBottom>
        Settings
      </Typography>

      {/* TestRail Configuration */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          TestRail Integration
        </Typography>
        <Divider sx={{ mb: 2 }} />

        <Grid container spacing={2}>
          <Grid item xs={12}>
            <TextField
              fullWidth
              label="TestRail URL"
              value={testrailUrl}
              onChange={(e) => setTestrailUrl(e.target.value)}
              placeholder="https://yourcompany.testrail.io"
            />
          </Grid>
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              label="Username"
              value={testrailUsername}
              onChange={(e) => setTestrailUsername(e.target.value)}
            />
          </Grid>
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              type="password"
              label="API Key"
              value={testrailApiKey}
              onChange={(e) => setTestrailApiKey(e.target.value)}
            />
          </Grid>
          <Grid item xs={12}>
            <FormControl fullWidth>
              <InputLabel>Selected Projects</InputLabel>
              <Select
                multiple
                value={selectedProjects}
                onChange={(e) => setSelectedProjects(e.target.value)}
                input={<OutlinedInput label="Selected Projects" />}
                renderValue={(selected) => (
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                    {selected.map((value) => {
                      const project = availableProjects.find((p) => p.project_id === value);
                      return <Chip key={value} label={project?.name || value} size="small" />;
                    })}
                  </Box>
                )}
              >
                {availableProjects.map((project) => (
                  <MenuItem key={project.project_id} value={project.project_id}>
                    {project.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12}>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <Button
                variant="outlined"
                onClick={handleTestConnection}
                disabled={testingConnection}
                startIcon={testingConnection ? <CircularProgress size={20} /> : <CheckCircleIcon />}
              >
                {testingConnection ? 'Testing...' : 'Test Connection'}
              </Button>
              <Button variant="contained" onClick={handleSaveTestRail}>
                Save TestRail Settings
              </Button>
              <Button
                variant="contained"
                color="secondary"
                onClick={handleSync}
                disabled={syncing}
                startIcon={syncing ? <CircularProgress size={20} /> : <SyncIcon />}
              >
                {syncing ? 'Syncing...' : 'Sync Now'}
              </Button>
            </Box>
          </Grid>
        </Grid>
      </Paper>

      {/* AI Configuration */}
      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>
          AI Configuration
        </Typography>
        <Divider sx={{ mb: 2 }} />

        <Grid container spacing={2}>
          <Grid item xs={12}>
            <TextField
              fullWidth
              type="password"
              label="Claude API Key"
              value={claudeApiKey}
              onChange={(e) => setClaudeApiKey(e.target.value)}
              placeholder="sk-ant-..."
            />
          </Grid>
          <Grid item xs={12} md={6}>
            <FormControl fullWidth>
              <InputLabel>Model</InputLabel>
              <Select value={model} onChange={(e) => setModel(e.target.value)} label="Model">
                <MenuItem value="claude-sonnet-4-20250514">Claude Sonnet 4</MenuItem>
                <MenuItem value="claude-opus-4-20250514">Claude Opus 4</MenuItem>
                <MenuItem value="claude-haiku-4-20250514">Claude Haiku 4</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={3}>
            <TextField
              fullWidth
              type="number"
              label="Temperature"
              value={temperature}
              onChange={(e) => setTemperature(e.target.value)}
              inputProps={{ min: 0, max: 1, step: 0.1 }}
            />
          </Grid>
          <Grid item xs={12} md={3}>
            <TextField
              fullWidth
              type="number"
              label="Max Tokens"
              value={maxTokens}
              onChange={(e) => setMaxTokens(e.target.value)}
              inputProps={{ min: 1000, max: 8000, step: 100 }}
            />
          </Grid>
          <Grid item xs={12}>
            <Button variant="contained" onClick={handleSaveAI}>
              Save AI Settings
            </Button>
          </Grid>
        </Grid>
      </Paper>
    </Container>
  );
}

export default Settings;

const { query } = require('../config/database');
const axios = require('axios');
const logger = require('../utils/logger');

class SettingsController {
  async getAllSettings(req, res, next) {
    try {
      const result = await query('SELECT key, value FROM settings');
      
      const settings = {};
      result.rows.forEach(row => {
        settings[row.key] = row.value;
      });

      res.json({ settings });
    } catch (error) {
      next(error);
    }
  }

  async updateTestRailSettings(req, res, next) {
    try {
      const { url, username, api_key, enabled, selected_projects } = req.body;

      const settingsValue = {
        url: url || '',
        username: username || '',
        api_key: api_key || '',
        enabled: enabled !== undefined ? enabled : false,
        selected_projects: selected_projects || [],
      };

      await query(
        `UPDATE settings SET value = $1, updated_at = CURRENT_TIMESTAMP WHERE key = 'testrail'`,
        [JSON.stringify(settingsValue)]
      );

      logger.info('TestRail settings updated', { user: req.user.email });

      res.json({
        message: 'TestRail settings updated successfully',
        settings: settingsValue,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateAISettings(req, res, next) {
    try {
      const { claude_api_key, model, temperature, max_tokens } = req.body;

      const settingsValue = {
        claude_api_key: claude_api_key || '',
        model: model || 'claude-sonnet-4-20250514',
        temperature: temperature !== undefined ? temperature : 0.7,
        max_tokens: max_tokens !== undefined ? max_tokens : 4000,
      };

      await query(
        `UPDATE settings SET value = $1, updated_at = CURRENT_TIMESTAMP WHERE key = 'ai'`,
        [JSON.stringify(settingsValue)]
      );

      logger.info('AI settings updated', { user: req.user.email });

      res.json({
        message: 'AI settings updated successfully',
        settings: settingsValue,
      });
    } catch (error) {
      next(error);
    }
  }

  async testTestRailConnection(req, res, next) {
    try {
      const { url, username, api_key } = req.body;

      if (!url || !username || !api_key) {
        return res.status(400).json({ error: 'URL, username, and API key are required' });
      }

      // Test connection by fetching projects
      const auth = Buffer.from(`${username}:${api_key}`).toString('base64');
      const response = await axios.get(`${url}/index.php?/api/v2/get_projects`, {
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
        timeout: 10000,
      });

      if (response.status === 200) {
        logger.info('TestRail connection test successful', {
          url,
          username,
          projectCount: response.data.projects?.length || 0,
        });

        res.json({
          success: true,
          message: 'Connection successful',
          projectCount: response.data.projects?.length || 0,
        });
      } else {
        res.status(400).json({
          success: false,
          error: 'Failed to connect to TestRail',
        });
      }
    } catch (error) {
      logger.error('TestRail connection test failed', {
        error: error.message,
        response: error.response?.data,
      });

      res.status(400).json({
        success: false,
        error: error.response?.data?.error || error.message || 'Connection failed',
      });
    }
  }
}

module.exports = new SettingsController();

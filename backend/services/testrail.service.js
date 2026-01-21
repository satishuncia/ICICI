const axios = require('axios');
const { query, transaction } = require('../config/database');
const logger = require('../utils/logger');

class TestRailService {
  constructor() {
    this.client = null;
    this.config = null;
  }

  async initialize() {
    const result = await query(`SELECT value FROM settings WHERE key = 'testrail'`);
    
    if (result.rows.length === 0) {
      throw new Error('TestRail settings not configured');
    }

    this.config = result.rows[0].value;

    if (!this.config.url || !this.config.username || !this.config.api_key) {
      throw new Error('TestRail credentials incomplete');
    }

    const auth = Buffer.from(`${this.config.username}:${this.config.api_key}`).toString('base64');
    
    this.client = axios.create({
      baseURL: `${this.config.url}/index.php?/api/v2`,
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    });

    return this;
  }

  async makeRequest(endpoint, method = 'GET', data = null) {
    try {
      const response = await this.client({
        method,
        url: endpoint,
        data,
      });
      return response.data;
    } catch (error) {
      logger.error('TestRail API error', {
        endpoint,
        error: error.message,
        response: error.response?.data,
      });
      throw new Error(`TestRail API error: ${error.response?.data?.error || error.message}`);
    }
  }

  async getProjects() {
    await this.initialize();
    const response = await this.makeRequest('/get_projects');
    return response.projects || response;
  }

  async getProject(projectId) {
    await this.initialize();
    return await this.makeRequest(`/get_project/${projectId}`);
  }

  async getSections(projectId) {
    await this.initialize();
    const response = await this.makeRequest(`/get_sections/${projectId}`);
    return response.sections || response;
  }

  async getCases(projectId, suiteId = null) {
    await this.initialize();
    const endpoint = suiteId 
      ? `/get_cases/${projectId}&suite_id=${suiteId}`
      : `/get_cases/${projectId}`;
    const response = await this.makeRequest(endpoint);
    return response.cases || response;
  }

  async addCase(sectionId, testCase) {
    await this.initialize();
    return await this.makeRequest(`/add_case/${sectionId}`, 'POST', testCase);
  }

  async updateCase(caseId, testCase) {
    await this.initialize();
    return await this.makeRequest(`/update_case/${caseId}`, 'POST', testCase);
  }

  async syncProjects() {
    await this.initialize();
    
    const projects = await this.getProjects();
    const selectedProjects = this.config.selected_projects || [];

    const syncedProjects = [];

    for (const project of projects) {
      // Only sync selected projects if specified
      if (selectedProjects.length > 0 && !selectedProjects.includes(project.id)) {
        continue;
      }

      try {
        await query(
          `INSERT INTO testrail_projects (project_id, name, announcement, is_active, last_synced_at)
           VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
           ON CONFLICT (project_id) 
           DO UPDATE SET 
             name = EXCLUDED.name,
             announcement = EXCLUDED.announcement,
             last_synced_at = CURRENT_TIMESTAMP`,
          [project.id, project.name, project.announcement || '', true]
        );

        syncedProjects.push(project);
        logger.info('Synced TestRail project', { projectId: project.id, name: project.name });
      } catch (error) {
        logger.error('Failed to sync project', { projectId: project.id, error: error.message });
      }
    }

    return syncedProjects;
  }

  async syncSections(projectId) {
    await this.initialize();
    
    const sections = await this.getSections(projectId);

    for (const section of sections) {
      try {
        await query(
          `INSERT INTO testrail_sections (section_id, project_id, name, parent_id, depth)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (section_id) 
           DO UPDATE SET 
             name = EXCLUDED.name,
             parent_id = EXCLUDED.parent_id,
             depth = EXCLUDED.depth`,
          [section.id, projectId, section.name, section.parent_id || null, section.depth || 0]
        );

        logger.debug('Synced section', { sectionId: section.id, name: section.name });
      } catch (error) {
        logger.error('Failed to sync section', { sectionId: section.id, error: error.message });
      }
    }

    return sections;
  }

  async syncTestCases(projectId) {
    await this.initialize();
    
    const cases = await this.getCases(projectId);

    for (const testCase of cases) {
      try {
        await query(
          `INSERT INTO testrail_test_cases (
            case_id, project_id, section_id, title, type_id, priority_id, template_id, custom_fields
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           ON CONFLICT (case_id) 
           DO UPDATE SET 
             section_id = EXCLUDED.section_id,
             title = EXCLUDED.title,
             type_id = EXCLUDED.type_id,
             priority_id = EXCLUDED.priority_id,
             template_id = EXCLUDED.template_id,
             custom_fields = EXCLUDED.custom_fields,
             updated_at = CURRENT_TIMESTAMP`,
          [
            testCase.id,
            projectId,
            testCase.section_id,
            testCase.title,
            testCase.type_id,
            testCase.priority_id,
            testCase.template_id,
            JSON.stringify(testCase),
          ]
        );

        logger.debug('Synced test case', { caseId: testCase.id, title: testCase.title });
      } catch (error) {
        logger.error('Failed to sync test case', { caseId: testCase.id, error: error.message });
      }
    }

    return cases;
  }

  async syncAll() {
    await this.initialize();
    
    logger.info('Starting full TestRail sync');

    const projects = await this.syncProjects();
    
    for (const project of projects) {
      await this.syncSections(project.id);
      await this.syncTestCases(project.id);
    }

    logger.info('TestRail sync completed', { projectCount: projects.length });

    return { projects: projects.length };
  }
}

module.exports = new TestRailService();

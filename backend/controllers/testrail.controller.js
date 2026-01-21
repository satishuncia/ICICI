const testrailService = require('../services/testrail.service');
const { query } = require('../config/database');
const logger = require('../utils/logger');

class TestRailController {
  async syncAll(req, res, next) {
    try {
      logger.info('Starting full TestRail sync', { user: req.user.email });
      
      const result = await testrailService.syncAll();
      
      res.json({
        message: 'TestRail sync completed successfully',
        ...result,
      });
    } catch (error) {
      next(error);
    }
  }

  async syncProjects(req, res, next) {
    try {
      logger.info('Syncing TestRail projects', { user: req.user.email });
      
      const projects = await testrailService.syncProjects();
      
      res.json({
        message: 'Projects synced successfully',
        count: projects.length,
        projects,
      });
    } catch (error) {
      next(error);
    }
  }

  async syncProject(req, res, next) {
    try {
      const { projectId } = req.params;
      
      logger.info('Syncing TestRail project data', { projectId, user: req.user.email });
      
      await testrailService.syncSections(parseInt(projectId));
      const cases = await testrailService.syncTestCases(parseInt(projectId));
      
      res.json({
        message: 'Project data synced successfully',
        projectId,
        testCaseCount: cases.length,
      });
    } catch (error) {
      next(error);
    }
  }

  async getProjects(req, res, next) {
    try {
      const result = await query(
        `SELECT project_id, name, announcement, is_active, last_synced_at, created_at
         FROM testrail_projects
         WHERE is_active = true
         ORDER BY name`
      );

      res.json({ projects: result.rows });
    } catch (error) {
      next(error);
    }
  }

  async getModules(req, res, next) {
    try {
      const { projectId } = req.params;

      const result = await query(
        `SELECT section_id, name, parent_id, depth
         FROM testrail_sections
         WHERE project_id = $1
         ORDER BY depth, name`,
        [projectId]
      );

      res.json({ modules: result.rows });
    } catch (error) {
      next(error);
    }
  }

  async getTestCases(req, res, next) {
    try {
      const { projectId } = req.params;
      const { sectionId, limit = 100, offset = 0 } = req.query;

      let queryStr = `
        SELECT 
          tc.case_id, 
          tc.title, 
          tc.section_id,
          tc.type_id,
          tc.priority_id,
          tc.custom_fields,
          s.name as section_name
        FROM testrail_test_cases tc
        LEFT JOIN testrail_sections s ON tc.section_id = s.section_id
        WHERE tc.project_id = $1
      `;
      
      const params = [projectId];

      if (sectionId) {
        queryStr += ` AND tc.section_id = $${params.length + 1}`;
        params.push(sectionId);
      }

      queryStr += ` ORDER BY tc.case_id LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
      params.push(parseInt(limit), parseInt(offset));

      const result = await query(queryStr, params);

      // Get total count
      let countQuery = 'SELECT COUNT(*) FROM testrail_test_cases WHERE project_id = $1';
      const countParams = [projectId];
      
      if (sectionId) {
        countQuery += ' AND section_id = $2';
        countParams.push(sectionId);
      }

      const countResult = await query(countQuery, countParams);

      res.json({
        testCases: result.rows,
        total: parseInt(countResult.rows[0].count),
        limit: parseInt(limit),
        offset: parseInt(offset),
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new TestRailController();

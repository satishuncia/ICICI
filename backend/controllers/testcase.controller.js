const { query } = require('../config/database');
const testrailService = require('../services/testrail.service');
const ExcelJS = require('exceljs');
const logger = require('../utils/logger');

class TestCaseController {
  async getTestCases(req, res, next) {
    try {
      const { sessionId } = req.params;
      const { status, type, priority } = req.query;

      let queryStr = `
        SELECT 
          id, title, description, preconditions, steps, expected_results,
          priority, type, module, risk_score, source_type, status,
          testrail_case_id, created_at, updated_at
        FROM generated_test_cases
        WHERE session_id = $1
      `;

      const params = [sessionId];

      if (status) {
        queryStr += ` AND status = $${params.length + 1}`;
        params.push(status);
      }

      if (type) {
        queryStr += ` AND type = $${params.length + 1}`;
        params.push(type);
      }

      if (priority) {
        queryStr += ` AND priority = $${params.length + 1}`;
        params.push(priority);
      }

      queryStr += ' ORDER BY risk_score DESC, created_at';

      const result = await query(queryStr, params);

      res.json({
        sessionId,
        count: result.rows.length,
        testCases: result.rows,
      });
    } catch (error) {
      next(error);
    }
  }

  async getTestCase(req, res, next) {
    try {
      const { id } = req.params;

      const result = await query(
        `SELECT * FROM generated_test_cases WHERE id = $1`,
        [id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Test case not found' });
      }

      res.json({ testCase: result.rows[0] });
    } catch (error) {
      next(error);
    }
  }

  async createTestCase(req, res, next) {
    try {
      const {
        sessionId,
        title,
        description,
        preconditions,
        steps,
        expected_results,
        priority,
        type,
        module,
        risk_score,
        source_type,
      } = req.body;

      if (!sessionId || !title) {
        return res.status(400).json({ error: 'Session ID and title are required' });
      }

      const result = await query(
        `INSERT INTO generated_test_cases (
          session_id, title, description, preconditions, steps, expected_results,
          priority, type, module, risk_score, source_type, status
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        RETURNING *`,
        [
          sessionId,
          title,
          description || '',
          preconditions || '',
          JSON.stringify(steps || []),
          JSON.stringify(expected_results || []),
          priority || 'Medium',
          type || 'Functional',
          module || 'General',
          risk_score || 0.5,
          source_type || 'manual',
          'draft',
        ]
      );

      logger.info('Test case created', {
        id: result.rows[0].id,
        user: req.user.email,
      });

      res.status(201).json({
        message: 'Test case created successfully',
        testCase: result.rows[0],
      });
    } catch (error) {
      next(error);
    }
  }

  async updateTestCase(req, res, next) {
    try {
      const { id } = req.params;
      const {
        title,
        description,
        preconditions,
        steps,
        expected_results,
        priority,
        type,
        module,
        risk_score,
      } = req.body;

      const result = await query(
        `UPDATE generated_test_cases
         SET title = COALESCE($1, title),
             description = COALESCE($2, description),
             preconditions = COALESCE($3, preconditions),
             steps = COALESCE($4, steps),
             expected_results = COALESCE($5, expected_results),
             priority = COALESCE($6, priority),
             type = COALESCE($7, type),
             module = COALESCE($8, module),
             risk_score = COALESCE($9, risk_score),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $10
         RETURNING *`,
        [
          title,
          description,
          preconditions,
          steps ? JSON.stringify(steps) : null,
          expected_results ? JSON.stringify(expected_results) : null,
          priority,
          type,
          module,
          risk_score,
          id,
        ]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Test case not found' });
      }

      logger.info('Test case updated', { id, user: req.user.email });

      res.json({
        message: 'Test case updated successfully',
        testCase: result.rows[0],
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteTestCase(req, res, next) {
    try {
      const { id } = req.params;

      const result = await query(
        `DELETE FROM generated_test_cases WHERE id = $1 RETURNING id`,
        [id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Test case not found' });
      }

      logger.info('Test case deleted', { id, user: req.user.email });

      res.json({ message: 'Test case deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  async approveTestCases(req, res, next) {
    try {
      const { testCaseIds } = req.body;

      if (!testCaseIds || testCaseIds.length === 0) {
        return res.status(400).json({ error: 'Test case IDs are required' });
      }

      await query(
        `UPDATE generated_test_cases
         SET status = 'approved', updated_at = CURRENT_TIMESTAMP
         WHERE id = ANY($1) AND status = 'draft'`,
        [testCaseIds]
      );

      logger.info('Test cases approved', {
        count: testCaseIds.length,
        user: req.user.email,
      });

      res.json({
        message: 'Test cases approved successfully',
        count: testCaseIds.length,
      });
    } catch (error) {
      next(error);
    }
  }

  async pushToTestRail(req, res, next) {
    try {
      const { sessionId, sectionId } = req.body;

      if (!sessionId || !sectionId) {
        return res.status(400).json({ error: 'Session ID and section ID are required' });
      }

      // Get approved test cases
      const result = await query(
        `SELECT * FROM generated_test_cases
         WHERE session_id = $1 AND status = 'approved'`,
        [sessionId]
      );

      if (result.rows.length === 0) {
        return res.status(400).json({ error: 'No approved test cases found' });
      }

      logger.info('Pushing test cases to TestRail', {
        sessionId,
        sectionId,
        count: result.rows.length,
        user: req.user.email,
      });

      const pushedCases = [];
      const errors = [];

      for (const testCase of result.rows) {
        try {
          // Format test case for TestRail
          const testrailCase = {
            title: testCase.title,
            custom_preconds: testCase.preconditions,
            custom_steps_separated: testCase.steps.map((step, index) => ({
              content: step,
              expected: testCase.expected_results[index] || '',
            })),
          };

          // Add to TestRail
          const createdCase = await testrailService.addCase(sectionId, testrailCase);

          // Update database with TestRail case ID
          await query(
            `UPDATE generated_test_cases
             SET testrail_case_id = $1, status = 'pushed', updated_at = CURRENT_TIMESTAMP
             WHERE id = $2`,
            [createdCase.id, testCase.id]
          );

          pushedCases.push({
            id: testCase.id,
            testrail_case_id: createdCase.id,
          });
        } catch (error) {
          logger.error('Failed to push test case', {
            testCaseId: testCase.id,
            error: error.message,
          });
          errors.push({
            id: testCase.id,
            title: testCase.title,
            error: error.message,
          });
        }
      }

      res.json({
        message: 'Test cases push completed',
        successful: pushedCases.length,
        failed: errors.length,
        pushedCases,
        errors,
      });
    } catch (error) {
      next(error);
    }
  }

  async exportToExcel(req, res, next) {
    try {
      const { sessionId } = req.params;

      const result = await query(
        `SELECT * FROM generated_test_cases WHERE session_id = $1 ORDER BY risk_score DESC`,
        [sessionId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'No test cases found for this session' });
      }

      // Create Excel workbook
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Test Cases');

      // Add headers
      worksheet.columns = [
        { header: 'ID', key: 'id', width: 10 },
        { header: 'Title', key: 'title', width: 40 },
        { header: 'Description', key: 'description', width: 50 },
        { header: 'Preconditions', key: 'preconditions', width: 30 },
        { header: 'Steps', key: 'steps', width: 50 },
        { header: 'Expected Results', key: 'expected_results', width: 50 },
        { header: 'Priority', key: 'priority', width: 15 },
        { header: 'Type', key: 'type', width: 20 },
        { header: 'Module', key: 'module', width: 25 },
        { header: 'Risk Score', key: 'risk_score', width: 12 },
        { header: 'Source Type', key: 'source_type', width: 15 },
        { header: 'Status', key: 'status', width: 15 },
      ];

      // Add data
      result.rows.forEach((testCase) => {
        worksheet.addRow({
          id: testCase.id,
          title: testCase.title,
          description: testCase.description,
          preconditions: testCase.preconditions,
          steps: Array.isArray(testCase.steps)
            ? testCase.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')
            : testCase.steps,
          expected_results: Array.isArray(testCase.expected_results)
            ? testCase.expected_results.map((r, i) => `${i + 1}. ${r}`).join('\n')
            : testCase.expected_results,
          priority: testCase.priority,
          type: testCase.type,
          module: testCase.module,
          risk_score: testCase.risk_score,
          source_type: testCase.source_type,
          status: testCase.status,
        });
      });

      // Style header row
      worksheet.getRow(1).font = { bold: true };
      worksheet.getRow(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF4472C4' },
      };

      // Set response headers
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader(
        'Content-Disposition',
        `attachment; filename=test-cases-${sessionId}.xlsx`
      );

      // Write to response
      await workbook.xlsx.write(res);
      res.end();

      logger.info('Test cases exported to Excel', { sessionId, count: result.rows.length });
    } catch (error) {
      next(error);
    }
  }

  async exportToCSV(req, res, next) {
    try {
      const { sessionId } = req.params;

      const result = await query(
        `SELECT * FROM generated_test_cases WHERE session_id = $1 ORDER BY risk_score DESC`,
        [sessionId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'No test cases found for this session' });
      }

      // Create CSV content
      const headers = [
        'ID',
        'Title',
        'Description',
        'Preconditions',
        'Steps',
        'Expected Results',
        'Priority',
        'Type',
        'Module',
        'Risk Score',
        'Source Type',
        'Status',
      ];

      let csv = headers.join(',') + '\n';

      result.rows.forEach((testCase) => {
        const row = [
          testCase.id,
          `"${testCase.title.replace(/"/g, '""')}"`,
          `"${(testCase.description || '').replace(/"/g, '""')}"`,
          `"${(testCase.preconditions || '').replace(/"/g, '""')}"`,
          `"${Array.isArray(testCase.steps) ? testCase.steps.join('; ') : testCase.steps}"`,
          `"${Array.isArray(testCase.expected_results) ? testCase.expected_results.join('; ') : testCase.expected_results}"`,
          testCase.priority,
          testCase.type,
          testCase.module,
          testCase.risk_score,
          testCase.source_type,
          testCase.status,
        ];

        csv += row.join(',') + '\n';
      });

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=test-cases-${sessionId}.csv`);
      res.send(csv);

      logger.info('Test cases exported to CSV', { sessionId, count: result.rows.length });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new TestCaseController();

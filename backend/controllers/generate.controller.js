const { query } = require('../config/database');
const documentService = require('../services/document.service');
const aiService = require('../services/ai.service');
const logger = require('../utils/logger');
const { v4: uuidv4 } = require('crypto');

class GenerateController {
  async uploadDocument(req, res, next) {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const { originalname, filename, path, size, mimetype } = req.file;
      const sessionId = uuidv4();

      logger.info('Document uploaded', {
        sessionId,
        originalname,
        size,
        mimetype,
        user: req.user.email,
      });

      // Extract text from document
      const extractedText = await documentService.extractText(path, mimetype);
      const cleanedText = documentService.cleanText(extractedText);

      // Store document info in database
      await query(
        `INSERT INTO document_uploads (session_id, filename, file_path, file_size, file_type, processed, extracted_text)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [sessionId, originalname, path, size, mimetype, true, cleanedText]
      );

      // Parse business scenario
      const parsedScenario = documentService.parseBusinessScenario(cleanedText);

      res.json({
        message: 'Document uploaded and processed successfully',
        sessionId,
        filename: originalname,
        size,
        extractedTextLength: cleanedText.length,
        parsedScenario: {
          hasOverview: !!parsedScenario.overview,
          requirementsCount: parsedScenario.requirements.length,
          userStoriesCount: parsedScenario.userStories.length,
          acceptanceCriteriaCount: parsedScenario.acceptanceCriteria.length,
        },
      });
    } catch (error) {
      logger.error('Document upload error', { error: error.message });
      next(error);
    }
  }

  async generateTestCases(req, res, next) {
    try {
      const { sessionId, affectedModules, projectIds } = req.body;

      if (!sessionId) {
        return res.status(400).json({ error: 'Session ID is required' });
      }

      if (!affectedModules || affectedModules.length === 0) {
        return res.status(400).json({ error: 'At least one affected module must be selected' });
      }

      logger.info('Starting test case generation', {
        sessionId,
        affectedModules,
        projectIds,
        user: req.user.email,
      });

      // Get uploaded document
      const docResult = await query(
        `SELECT extracted_text FROM document_uploads WHERE session_id = $1`,
        [sessionId]
      );

      if (docResult.rows.length === 0) {
        return res.status(404).json({ error: 'Document not found for this session' });
      }

      const extractedText = docResult.rows[0].extracted_text;
      const parsedScenario = documentService.parseBusinessScenario(extractedText);

      // Get affected modules details
      const modulesResult = await query(
        `SELECT section_id, name, project_id FROM testrail_sections WHERE section_id = ANY($1)`,
        [affectedModules]
      );

      // Search for similar test cases using vector search
      const similarTestCases = await aiService.searchSimilarTestCases(
        extractedText,
        projectIds || [],
        10
      );

      // Get defect history for affected modules
      const defectResult = await query(
        `SELECT defect_type, severity, module, occurrence_count, description
         FROM defect_history
         WHERE module = ANY($1)
         ORDER BY occurrence_count DESC, last_occurred_at DESC
         LIMIT 10`,
        [modulesResult.rows.map(m => m.name)]
      );

      // Generate test cases using AI
      const testCases = await aiService.generateTestCases({
        businessScenario: parsedScenario,
        affectedModules: modulesResult.rows,
        similarTestCases,
        defectHistory: defectResult.rows,
        projectContext: {
          projectIds: projectIds || [],
        },
      });

      // Store generated test cases
      for (const testCase of testCases) {
        await query(
          `INSERT INTO generated_test_cases (
            session_id, title, description, preconditions, steps, expected_results,
            priority, type, module, risk_score, source_type, status
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
          [
            sessionId,
            testCase.title,
            testCase.description,
            testCase.preconditions,
            JSON.stringify(testCase.steps),
            JSON.stringify(testCase.expected_results),
            testCase.priority,
            testCase.type,
            testCase.module,
            testCase.risk_score,
            testCase.source_type,
            'draft',
          ]
        );
      }

      logger.info('Test cases generated and stored', {
        sessionId,
        count: testCases.length,
      });

      res.json({
        message: 'Test cases generated successfully',
        sessionId,
        count: testCases.length,
        testCases,
      });
    } catch (error) {
      logger.error('Test case generation error', { error: error.message });
      next(error);
    }
  }

  async getSessionTestCases(req, res, next) {
    try {
      const { sessionId } = req.params;

      const result = await query(
        `SELECT 
          id, title, description, preconditions, steps, expected_results,
          priority, type, module, risk_score, source_type, status,
          created_at, updated_at
         FROM generated_test_cases
         WHERE session_id = $1
         ORDER BY risk_score DESC, created_at`,
        [sessionId]
      );

      res.json({
        sessionId,
        count: result.rows.length,
        testCases: result.rows,
      });
    } catch (error) {
      next(error);
    }
  }

  async getAllSessions(req, res, next) {
    try {
      const result = await query(
        `SELECT 
          du.session_id,
          du.filename,
          du.file_size,
          du.created_at,
          COUNT(gtc.id) as test_case_count,
          SUM(CASE WHEN gtc.status = 'approved' THEN 1 ELSE 0 END) as approved_count,
          SUM(CASE WHEN gtc.status = 'pushed' THEN 1 ELSE 0 END) as pushed_count
         FROM document_uploads du
         LEFT JOIN generated_test_cases gtc ON du.session_id = gtc.session_id
         GROUP BY du.session_id, du.filename, du.file_size, du.created_at
         ORDER BY du.created_at DESC
         LIMIT 50`
      );

      res.json({ sessions: result.rows });
    } catch (error) {
      next(error);
    }
  }
}

// Generate UUID (simple implementation)
function uuidv4() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

module.exports = new GenerateController();

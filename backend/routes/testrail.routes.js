const express = require('express');
const router = express.Router();
const testrailController = require('../controllers/testrail.controller');

// POST /api/testrail/sync - Sync all data from TestRail
router.post('/sync', testrailController.syncAll);

// POST /api/testrail/sync/projects - Sync only projects
router.post('/sync/projects', testrailController.syncProjects);

// POST /api/testrail/sync/project/:projectId - Sync specific project data
router.post('/sync/project/:projectId', testrailController.syncProject);

// GET /api/testrail/projects - Get all synced projects
router.get('/projects', testrailController.getProjects);

// GET /api/testrail/projects/:projectId/modules - Get modules/sections for a project
router.get('/projects/:projectId/modules', testrailController.getModules);

// GET /api/testrail/projects/:projectId/test-cases - Get test cases for a project
router.get('/projects/:projectId/test-cases', testrailController.getTestCases);

module.exports = router;

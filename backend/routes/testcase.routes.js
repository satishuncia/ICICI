const express = require('express');
const router = express.Router();
const testCaseController = require('../controllers/testcase.controller');

// GET /api/test-cases/:sessionId - Get test cases for session
router.get('/:sessionId', testCaseController.getTestCases);

// GET /api/test-cases/detail/:id - Get single test case
router.get('/detail/:id', testCaseController.getTestCase);

// POST /api/test-cases - Create new test case
router.post('/', testCaseController.createTestCase);

// PUT /api/test-cases/:id - Update test case
router.put('/:id', testCaseController.updateTestCase);

// DELETE /api/test-cases/:id - Delete test case
router.delete('/:id', testCaseController.deleteTestCase);

// POST /api/test-cases/approve - Approve test cases
router.post('/approve', testCaseController.approveTestCases);

// POST /api/test-cases/push-to-testrail - Push approved cases to TestRail
router.post('/push-to-testrail', testCaseController.pushToTestRail);

// GET /api/test-cases/export/excel/:sessionId - Export to Excel
router.get('/export/excel/:sessionId', testCaseController.exportToExcel);

// GET /api/test-cases/export/csv/:sessionId - Export to CSV
router.get('/export/csv/:sessionId', testCaseController.exportToCSV);

module.exports = router;

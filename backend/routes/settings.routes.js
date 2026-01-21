const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settings.controller');

// GET /api/settings
router.get('/', settingsController.getAllSettings);

// PUT /api/settings/testrail
router.put('/testrail', settingsController.updateTestRailSettings);

// PUT /api/settings/ai
router.put('/ai', settingsController.updateAISettings);

// POST /api/settings/testrail/test-connection
router.post('/testrail/test-connection', settingsController.testTestRailConnection);

module.exports = router;

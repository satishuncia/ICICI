const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const generateController = require('../controllers/generate.controller');

// Configure multer for file upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../uploads'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword',
      'text/plain',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ];

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF, DOCX, DOC, TXT, XLS, XLSX are allowed.'));
    }
  },
});

// POST /api/generate/upload - Upload business scenario document
router.post('/upload', upload.single('document'), generateController.uploadDocument);

// POST /api/generate/process - Generate test cases
router.post('/process', generateController.generateTestCases);

// GET /api/generate/sessions/:sessionId - Get generated test cases for a session
router.get('/sessions/:sessionId', generateController.getSessionTestCases);

// GET /api/generate/sessions - Get all sessions
router.get('/sessions', generateController.getAllSessions);

module.exports = router;

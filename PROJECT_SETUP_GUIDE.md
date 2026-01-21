# ICICI Test Case Generation Platform - Project Setup Guide

## ✅ Files Created (Backend)

1. **Backend Structure**
   - ✅ `/backend/package.json` - Dependencies
   - ✅ `/backend/server.js` - Main server file
   - ✅ `/backend/.env.example` - Environment variables template
   - ✅ `/backend/config/database.js` - Database configuration
   - ✅ `/backend/migrations/001_initial_schema.js` - Database schema
   - ✅ `/backend/migrations/run-migrations.js` - Migration runner

2. **Backend Utilities & Middleware**
   - ✅ `/backend/utils/logger.js` - Winston logger
   - ✅ `/backend/middleware/auth.js` - JWT authentication
   - ✅ `/backend/middleware/errorHandler.js` - Error handling

3. **Backend Routes**
   - ✅ `/backend/routes/auth.routes.js` - Authentication routes
   - ✅ `/backend/routes/settings.routes.js` - Settings routes
   - ✅ `/backend/routes/testrail.routes.js` - TestRail integration routes
   - ✅ `/backend/routes/generate.routes.js` - Test case generation routes
   - ✅ `/backend/routes/testcase.routes.js` - Test case management routes
   - ✅ `/backend/routes/dashboard.routes.js` - Dashboard routes

4. **Backend Controllers**
   - ✅ `/backend/controllers/auth.controller.js` - Authentication logic
   - ✅ `/backend/controllers/settings.controller.js` - Settings management
   - ✅ `/backend/controllers/testrail.controller.js` - TestRail operations
   - ✅ `/backend/controllers/generate.controller.js` - Test case generation
   - ✅ `/backend/controllers/testcase.controller.js` - Test case CRUD

5. **Backend Services**
   - ✅ `/backend/services/testrail.service.js` - TestRail API integration
   - ✅ `/backend/services/document.service.js` - Document processing
   - ✅ `/backend/services/ai.service.js` - Claude AI & Pinecone integration

## ✅ Files Created (Frontend)

1. **Frontend Structure**
   - ✅ `/frontend/package.json` - Dependencies
   - ✅ `/frontend/.env.example` - Environment variables
   - ✅ `/frontend/src/App.js` - Main application
   - ✅ `/frontend/src/services/api.js` - API service

2. **Frontend Components**
   - ✅ `/frontend/src/components/Auth/Login.js` - Login page
   - ✅ `/frontend/src/components/Layout/Sidebar.js` - Sidebar navigation
   - ✅ `/frontend/src/components/Dashboard/Dashboard.js` - Dashboard

## 📝 Remaining Frontend Components to Create

You need to create these frontend components:

### 1. Settings Component
**File:** `/frontend/src/components/Settings/Settings.js`

This component should include:
- TestRail configuration form (URL, Username, API Key)
- Test connection button
- Project selection (multi-select)
- AI settings (Claude API key, model selection)
- Sync button to sync TestRail data

### 2. Test Case Generator Component
**File:** `/frontend/src/components/TestCase/TestCaseGenerator.js`

This component should include:
- File upload area (drag & drop) - max 50MB
- Affected modules selection (fetched from TestRail)
- Project selection
- Generate button
- Progress indicator
- Redirect to review page after generation

### 3. Test Case Review Component
**File:** `/frontend/src/components/TestCase/TestCaseReview.js`

This component should include:
- Data table with all generated test cases
- CRUD operations (edit, delete, create new)
- Filters (status, priority, type)
- Approve button (bulk action)
- Push to TestRail button
- Export to Excel/CSV buttons
- Columns: ID, Title, Priority, Type, Module, Risk Score, Status, Actions

## 📋 Installation & Setup Steps

### 1. Install Backend Dependencies
```bash
cd backend
npm install
```

### 2. Setup Environment Variables
```bash
cp .env.example .env
# Edit .env with your actual credentials
```

### 3. Setup Database
```bash
# Create PostgreSQL database
createdb icici_test_platform

# Run migrations
npm run migrate
```

### 4. Start Backend Server
```bash
npm run dev
```

### 5. Install Frontend Dependencies
```bash
cd ../frontend
npm install
```

### 6. Setup Frontend Environment
```bash
cp .env.example .env
```

### 7. Start Frontend Server
```bash
npm start
```

### 8. Create Required Directories
```bash
# Backend
mkdir -p backend/uploads
mkdir -p backend/logs

# Frontend
mkdir -p frontend/public
```

## 🎯 Testing the Application

1. **Login**
   - Navigate to `http://localhost:3000`
   - Use credentials: `admin@uncia.ai` / `Admin@123`

2. **Configure Settings**
   - Go to Settings page
   - Add TestRail credentials
   - Test connection
   - Select projects to sync
   - Add Claude API key

3. **Sync TestRail**
   - Click sync button in settings
   - Wait for sync to complete

4. **Generate Test Cases**
   - Go to "Generate Test Cases" page
   - Upload a business scenario document (PDF, DOCX, etc.)
   - Select affected modules
   - Click "Generate Test Cases"
   - Wait for AI to generate test cases

5. **Review & Edit**
   - Review generated test cases in table
   - Edit, delete, or add new test cases
   - Approve test cases
   - Push approved cases to TestRail
   - Export to Excel/CSV

## 🔧 Additional Configuration

### Pinecone Setup
1. Create account at https://www.pinecone.io
2. Create an index named "test-cases-index"
3. Dimension: 1536 (for embeddings)
4. Metric: cosine
5. Add credentials to `.env`

### Claude AI Setup
1. Get API key from https://console.anthropic.com
2. Add to `.env` file
3. Default model: claude-sonnet-4-20250514

### TestRail Setup
1. Get your TestRail instance URL
2. Generate API key from TestRail
3. Add credentials to Settings page in the app

## 📊 Database Schema Overview

- **users** - Admin users
- **settings** - Application settings (TestRail, AI config)
- **testrail_projects** - Synced TestRail projects
- **testrail_sections** - TestRail modules/sections
- **testrail_test_cases** - Synced test cases from TestRail
- **document_uploads** - Uploaded business scenario documents
- **generated_test_cases** - AI-generated test cases
- **test_case_history** - Audit trail
- **defect_history** - Historical defects for learning
- **vector_embeddings** - Pinecone metadata

## 🎨 Frontend Component Structure

```
src/
├── App.js
├── services/
│   └── api.js
├── components/
│   ├── Auth/
│   │   └── Login.js
│   ├── Layout/
│   │   └── Sidebar.js
│   ├── Dashboard/
│   │   └── Dashboard.js
│   ├── Settings/
│   │   └── Settings.js ← TO CREATE
│   └── TestCase/
│       ├── TestCaseGenerator.js ← TO CREATE
│       └── TestCaseReview.js ← TO CREATE
└── index.js
```

## 🚀 Deployment Checklist (Later)

- [ ] Setup production database
- [ ] Configure environment variables for production
- [ ] Setup SSL certificates
- [ ] Configure CORS properly
- [ ] Setup backup strategy
- [ ] Configure logging for production
- [ ] Setup monitoring (e.g., Sentry)
- [ ] Configure CI/CD pipeline
- [ ] Setup Docker containers
- [ ] Configure Kubernetes (if needed)

## 📝 Notes

- Default admin credentials are created during migration
- File uploads are stored in `backend/uploads/`
- Logs are stored in `backend/logs/`
- Maximum file size: 50MB
- Supported file types: PDF, DOCX, DOC, TXT, XLS, XLSX
- One file at a time for upload

## 🔗 API Endpoints Summary

- `POST /api/auth/login` - Login
- `GET /api/dashboard/stats` - Dashboard statistics
- `GET /api/settings` - Get settings
- `PUT /api/settings/testrail` - Update TestRail settings
- `POST /api/testrail/sync` - Sync from TestRail
- `POST /api/generate/upload` - Upload document
- `POST /api/generate/process` - Generate test cases
- `GET /api/test-cases/:sessionId` - Get test cases
- `PUT /api/test-cases/:id` - Update test case
- `POST /api/test-cases/push-to-testrail` - Push to TestRail
- `GET /api/test-cases/export/excel/:sessionId` - Export Excel
- `GET /api/test-cases/export/csv/:sessionId` - Export CSV

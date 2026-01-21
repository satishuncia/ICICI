# 🚀 ICICI Test Case Generation Platform - Complete Project

## 📦 Project Overview

A comprehensive Test Case Generation and Execution Platform that uses AI (Claude) to generate intelligent test cases from business scenario documents, with full TestRail integration.

## ✨ Key Features

1. **AI-Powered Test Case Generation**
   - Upload business scenarios (PDF, DOCX, TXT, Excel)
   - AI analyzes documents and generates comprehensive test cases
   - Context-aware generation using TestRail history
   - Learns from defect patterns and existing test cases

2. **TestRail Integration**
   - Bi-directional sync with TestRail
   - Read existing test cases for context
   - Write generated test cases back to TestRail
   - Support for multiple projects and modules

3. **Intelligent Context Gathering**
   - Product-specific knowledge from TestRail
   - Historical defect analysis
   - Module dependency mapping
   - Risk-based test prioritization

4. **Test Case Management**
   - Full CRUD operations on generated test cases
   - Tabular review interface
   - Filtering by status, priority, type
   - Bulk approval and push to TestRail
   - Export to Excel/CSV

5. **Vector Search (Pinecone)**
   - Semantic similarity search for existing test cases
   - Pattern recognition from historical data
   - Intelligent test case recommendations

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Frontend (React + Material-UI)          │
│  • Login, Dashboard, Settings, Generator, Review            │
└──────────────────────┬──────────────────────────────────────┘
                       │ REST API
┌──────────────────────▼──────────────────────────────────────┐
│                  Backend (Node.js + Express)                 │
│  • Authentication • TestRail Sync • Document Processing     │
│  • AI Generation • Vector Search • Test Case Management     │
└────┬─────────────┬────────────────┬─────────────────────────┘
     │             │                │
     ▼             ▼                ▼
┌─────────┐  ┌──────────┐   ┌────────────┐
│PostgreSQL│  │ Pinecone │   │  TestRail  │
│ Database │  │Vector DB │   │    API     │
└─────────┘  └──────────┘   └────────────┘
```

## 📋 Complete File Structure

```
icici-test-platform/
├── README.md
├── PROJECT_SETUP_GUIDE.md
├── backend/
│   ├── package.json
│   ├── server.js
│   ├── .env.example
│   ├── .gitignore
│   ├── config/
│   │   └── database.js
│   ├── migrations/
│   │   ├── 001_initial_schema.js
│   │   └── run-migrations.js
│   ├── middleware/
│   │   ├── auth.js
│   │   └── errorHandler.js
│   ├── utils/
│   │   └── logger.js
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── settings.routes.js
│   │   ├── testrail.routes.js
│   │   ├── generate.routes.js
│   │   ├── testcase.routes.js
│   │   └── dashboard.routes.js
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── settings.controller.js
│   │   ├── testrail.controller.js
│   │   ├── generate.controller.js
│   │   └── testcase.controller.js
│   ├── services/
│   │   ├── testrail.service.js
│   │   ├── document.service.js
│   │   └── ai.service.js
│   ├── uploads/
│   │   └── .gitkeep
│   └── logs/
└── frontend/
    ├── package.json
    ├── .env.example
    ├── .gitignore
    ├── public/
    │   └── index.html
    └── src/
        ├── index.js
        ├── App.js
        ├── services/
        │   └── api.js
        └── components/
            ├── Auth/
            │   └── Login.js
            ├── Layout/
            │   └── Sidebar.js
            ├── Dashboard/
            │   └── Dashboard.js
            ├── Settings/
            │   └── Settings.js
            └── TestCase/
                ├── TestCaseGenerator.js
                └── TestCaseReview.js
```

## 🚀 Quick Start Guide

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- Pinecone account
- TestRail instance
- Claude API key

### Step 1: Clone & Setup Backend

```bash
# Install dependencies
cd backend
npm install

# Setup environment
cp .env.example .env
# Edit .env with your credentials:
# - DATABASE_URL
# - JWT_SECRET
# - CLAUDE_API_KEY
# - PINECONE_API_KEY

# Create database
createdb icici_test_platform

# Run migrations
npm run migrate

# Start server
npm run dev
```

### Step 2: Setup Frontend

```bash
cd frontend
npm install

# Setup environment
cp .env.example .env
# REACT_APP_API_URL=http://localhost:5000

# Start React app
npm start
```

### Step 3: Initial Configuration

1. Login with: `admin@uncia.ai` / `Admin@123`
2. Go to Settings
3. Configure TestRail:
   - URL: https://yourcompany.testrail.io
   - Username: your_email
   - API Key: from TestRail settings
   - Test connection
   - Select projects
   - Click "Sync Now"
4. Configure AI:
   - Add Claude API key
   - Select model (default: claude-sonnet-4-20250514)
   - Save settings

### Step 4: Generate Test Cases

1. Go to "Generate Test Cases"
2. Upload a business scenario document
3. Select affected projects
4. Select affected modules
5. Click "Generate Test Cases"
6. Wait for AI generation (20-60 seconds)
7. Review generated test cases
8. Edit, approve, and push to TestRail

## 📊 Database Schema

### Core Tables
- **users** - Admin users and authentication
- **settings** - Application configuration
- **testrail_projects** - Synced TestRail projects
- **testrail_sections** - TestRail modules/sections
- **testrail_test_cases** - Synced existing test cases
- **document_uploads** - Business scenario documents
- **generated_test_cases** - AI-generated test cases
- **defect_history** - Historical defects for learning
- **vector_embeddings** - Pinecone metadata

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user

### Dashboard
- `GET /api/dashboard/stats` - Dashboard statistics

### Settings
- `GET /api/settings` - Get all settings
- `PUT /api/settings/testrail` - Update TestRail config
- `PUT /api/settings/ai` - Update AI config
- `POST /api/settings/testrail/test-connection` - Test TestRail

### TestRail
- `POST /api/testrail/sync` - Full sync
- `GET /api/testrail/projects` - Get synced projects
- `GET /api/testrail/projects/:id/modules` - Get modules

### Generation
- `POST /api/generate/upload` - Upload document
- `POST /api/generate/process` - Generate test cases
- `GET /api/generate/sessions/:id` - Get test cases

### Test Cases
- `GET /api/test-cases/:sessionId` - Get test cases
- `PUT /api/test-cases/:id` - Update test case
- `DELETE /api/test-cases/:id` - Delete test case
- `POST /api/test-cases/approve` - Approve test cases
- `POST /api/test-cases/push-to-testrail` - Push to TestRail
- `GET /api/test-cases/export/excel/:sessionId` - Export Excel
- `GET /api/test-cases/export/csv/:sessionId` - Export CSV

## 🎨 UI Components

### Login Page
- Email/password authentication
- Default credentials displayed
- Error handling

### Dashboard
- Statistics cards (total, draft, approved, pushed)
- Recent sessions table
- Quick actions

### Settings
- TestRail configuration form
- Connection testing
- Project selection (multi-select)
- Sync button
- AI configuration (API key, model, parameters)

### Test Case Generator
- Drag & drop file upload
- Progress indicators
- Project selection
- Module selection
- Generate button

### Test Case Review
- Data table with pagination
- Filters (status, priority, type)
- CRUD operations (edit, delete)
- Bulk selection and approval
- Push to TestRail dialog
- Export to Excel/CSV

## 🧪 Testing Workflow

1. **Upload Document**: Business scenario in PDF/DOCX/TXT/Excel
2. **Select Context**: Choose affected projects and modules
3. **Generate**: AI analyzes and creates test cases
4. **Review**: View all generated test cases in table
5. **Edit**: Modify title, description, steps, priority, etc.
6. **Approve**: Bulk approve test cases
7. **Push**: Send approved cases to TestRail
8. **Export**: Download as Excel or CSV

## 🔐 Security Features

- JWT authentication
- Password hashing (bcrypt)
- SQL injection prevention (parameterized queries)
- CORS configuration
- Helmet security headers
- Input validation
- File upload restrictions (size, type)

## 📈 Future Enhancements

- [ ] User management and roles
- [ ] Test execution tracking
- [ ] Advanced analytics and reporting
- [ ] Jira integration
- [ ] Slack notifications
- [ ] Custom test case templates
- [ ] Multi-language support
- [ ] Dark mode
- [ ] Mobile app

## 🐛 Troubleshooting

### Database Connection Error
```bash
# Check PostgreSQL is running
sudo service postgresql status

# Verify database exists
psql -l

# Check connection string in .env
```

### TestRail Sync Fails
- Verify API credentials in Settings
- Test connection before syncing
- Check TestRail API limits
- Ensure projects are selected

### AI Generation Slow
- Claude API can take 20-60 seconds
- Check API key is valid
- Verify internet connection
- Check API rate limits

### File Upload Fails
- Max file size is 50MB
- Only PDF, DOCX, TXT, XLS, XLSX supported
- Check uploads directory permissions

## 📝 Notes

- Default admin: `admin@uncia.ai` / `Admin@123`
- One file upload at a time
- Test cases stored per session
- Vector embeddings improve over time
- Sync TestRail regularly for latest data

## 🤝 Support

For issues or questions:
1. Check troubleshooting section
2. Review API logs in `backend/logs/`
3. Check browser console for frontend errors
4. Contact Uncia AI support

## 📄 License

Proprietary - Uncia AI © 2025

# ICICI Test Case Generation & Execution Platform

## Architecture Overview

### Tech Stack
- **Frontend**: React 18 with Material-UI
- **Backend**: Node.js with Express
- **Database**: PostgreSQL
- **Vector Database**: Pinecone
- **AI**: Claude API (Anthropic)
- **Integration**: TestRail API

### System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Frontend (React)                         │
├─────────────────────────────────────────────────────────────┤
│  • Login Page                                               │
│  • Dashboard                                                │
│  • Settings (TestRail + AI Config)                         │
│  • Test Case Generator                                      │
│  • Test Case Review & CRUD                                  │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                  Backend API (Node.js)                       │
├─────────────────────────────────────────────────────────────┤
│  • Authentication Service                                   │
│  • TestRail Integration Service                            │
│  • Document Processing Service                              │
│  • AI Generation Service                                    │
│  • Vector Search Service                                    │
│  • Test Case Management Service                             │
└─────────────────────────────────────────────────────────────┘
                            │
        ┌───────────────────┼───────────────────┐
        ▼                   ▼                   ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│ PostgreSQL  │    │  Pinecone   │    │  TestRail   │
│  Database   │    │  Vector DB  │    │     API     │
└─────────────┘    └─────────────┘    └─────────────┘
```

## Features

### 1. Authentication
- Admin login (admin@uncia.ai/Admin@123)
- Session management

### 2. Dashboard
- Statistics overview
- Recent activities
- Quick actions

### 3. Settings
- **TestRail Configuration**
  - API URL, Username, API Key
  - Multi-project selection
  - Sync frequency settings
- **AI Configuration**
  - Claude API key
  - Model selection
  - Generation parameters

### 4. Test Case Generation
- **Context Gathering**:
  - TestRail existing test cases
  - Module dependencies
  - Defect history
  - Compliance requirements
  
- **Input**:
  - Business scenario upload (PDF, DOCX, TXT, Excel)
  - Max file size: 50MB
  - One file at a time
  - Affected modules selection
  
- **Processing**:
  - Vector similarity search
  - Impact analysis
  - Risk scoring
  - Pattern matching
  - AI generation
  
- **Output**:
  - Core test cases
  - Impact test cases
  - Edge cases
  - Compliance test cases
  - Integration test cases
  - Risk prioritization

### 5. Test Case Management
- Tabular display with CRUD operations
- Review and edit before confirmation
- Push to TestRail on confirmation
- Export to Excel/CSV

## Database Schema

### Users Table
```sql
- id (PK)
- email
- password_hash
- role
- created_at
- updated_at
```

### TestRail_Projects Table
```sql
- id (PK)
- project_id (TestRail ID)
- name
- is_active
- last_synced_at
- created_at
```

### TestRail_TestCases Table
```sql
- id (PK)
- case_id (TestRail ID)
- project_id (FK)
- title
- section_id
- priority_id
- type_id
- custom_fields (JSONB)
- created_at
- updated_at
```

### Generated_TestCases Table
```sql
- id (PK)
- session_id
- title
- description
- preconditions
- steps (JSONB)
- expected_results (JSONB)
- priority
- type
- module
- risk_score
- source_type (core/impact/edge/compliance/integration)
- status (draft/approved/pushed)
- created_at
- updated_at
```

### Document_Uploads Table
```sql
- id (PK)
- filename
- file_path
- file_size
- file_type
- processed
- created_at
```

### Settings Table
```sql
- id (PK)
- key
- value (JSONB)
- updated_at
```

## Installation & Setup

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- Pinecone account
- TestRail instance
- Claude API key

### Environment Variables
Create `.env` file in both frontend and backend:

**Backend (.env)**
```
PORT=5000
DATABASE_URL=postgresql://user:password@localhost:5432/icici_test_platform
JWT_SECRET=your_jwt_secret
CLAUDE_API_KEY=your_claude_api_key
PINECONE_API_KEY=your_pinecone_api_key
PINECONE_ENVIRONMENT=your_pinecone_environment
PINECONE_INDEX_NAME=test-cases-index
```

**Frontend (.env)**
```
REACT_APP_API_URL=http://localhost:5000
```

### Installation Steps

1. Clone repository
```bash
git clone https://github.com/satishuncia/ICICI.git
cd ICICI
```

2. Install backend dependencies
```bash
cd backend
npm install
```

3. Install frontend dependencies
```bash
cd ../frontend
npm install
```

4. Setup database
```bash
cd ../backend
npm run migrate
```

5. Start development servers
```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm start
```

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user

### Settings
- `GET /api/settings` - Get all settings
- `PUT /api/settings/testrail` - Update TestRail settings
- `PUT /api/settings/ai` - Update AI settings
- `POST /api/settings/testrail/test-connection` - Test TestRail connection

### TestRail Sync
- `POST /api/testrail/sync` - Sync all data from TestRail
- `GET /api/testrail/projects` - Get synced projects
- `GET /api/testrail/test-cases` - Get synced test cases
- `GET /api/testrail/modules` - Get modules/sections

### Test Case Generation
- `POST /api/generate/upload` - Upload business scenario document
- `POST /api/generate/process` - Generate test cases
- `GET /api/generate/sessions/:sessionId` - Get generated test cases

### Test Case Management
- `GET /api/test-cases/:sessionId` - Get test cases for session
- `POST /api/test-cases` - Create new test case
- `PUT /api/test-cases/:id` - Update test case
- `DELETE /api/test-cases/:id` - Delete test case
- `POST /api/test-cases/push-to-testrail` - Push approved cases to TestRail
- `GET /api/test-cases/export/excel` - Export to Excel
- `GET /api/test-cases/export/csv` - Export to CSV

## Development Workflow

1. **Phase 1**: Setup & Authentication
2. **Phase 2**: Dashboard & Sidebar
3. **Phase 3**: Settings & TestRail Integration
4. **Phase 4**: Document Upload & Processing
5. **Phase 5**: AI Generation Engine
6. **Phase 6**: Test Case Review & CRUD
7. **Phase 7**: TestRail Push & Export

## Testing
```bash
# Backend tests
cd backend
npm test

# Frontend tests
cd frontend
npm test
```

## Deployment
(To be configured later)

## License
Proprietary - Uncia AI

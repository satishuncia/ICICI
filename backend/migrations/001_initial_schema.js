const { pool } = require('../config/database');

const createTables = async () => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    // Users table
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        role VARCHAR(50) DEFAULT 'admin',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Settings table
    await client.query(`
      CREATE TABLE IF NOT EXISTS settings (
        id SERIAL PRIMARY KEY,
        key VARCHAR(100) UNIQUE NOT NULL,
        value JSONB NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // TestRail Projects table
    await client.query(`
      CREATE TABLE IF NOT EXISTS testrail_projects (
        id SERIAL PRIMARY KEY,
        project_id INTEGER UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        announcement TEXT,
        is_active BOOLEAN DEFAULT true,
        last_synced_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // TestRail Sections/Modules table
    await client.query(`
      CREATE TABLE IF NOT EXISTS testrail_sections (
        id SERIAL PRIMARY KEY,
        section_id INTEGER UNIQUE NOT NULL,
        project_id INTEGER REFERENCES testrail_projects(project_id),
        name VARCHAR(255) NOT NULL,
        parent_id INTEGER,
        depth INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // TestRail Test Cases table
    await client.query(`
      CREATE TABLE IF NOT EXISTS testrail_test_cases (
        id SERIAL PRIMARY KEY,
        case_id INTEGER UNIQUE NOT NULL,
        project_id INTEGER REFERENCES testrail_projects(project_id),
        section_id INTEGER,
        title TEXT NOT NULL,
        type_id INTEGER,
        priority_id INTEGER,
        template_id INTEGER,
        custom_fields JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Document Uploads table
    await client.query(`
      CREATE TABLE IF NOT EXISTS document_uploads (
        id SERIAL PRIMARY KEY,
        session_id VARCHAR(100) NOT NULL,
        filename VARCHAR(255) NOT NULL,
        file_path TEXT NOT NULL,
        file_size INTEGER NOT NULL,
        file_type VARCHAR(50) NOT NULL,
        processed BOOLEAN DEFAULT false,
        extracted_text TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Generated Test Cases table
    await client.query(`
      CREATE TABLE IF NOT EXISTS generated_test_cases (
        id SERIAL PRIMARY KEY,
        session_id VARCHAR(100) NOT NULL,
        title TEXT NOT NULL,
        description TEXT,
        preconditions TEXT,
        steps JSONB,
        expected_results JSONB,
        priority VARCHAR(50),
        type VARCHAR(50),
        module VARCHAR(255),
        risk_score DECIMAL(3,2),
        source_type VARCHAR(50),
        status VARCHAR(50) DEFAULT 'draft',
        testrail_case_id INTEGER,
        custom_fields JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Test Case History table (for learning)
    await client.query(`
      CREATE TABLE IF NOT EXISTS test_case_history (
        id SERIAL PRIMARY KEY,
        generated_case_id INTEGER REFERENCES generated_test_cases(id),
        action VARCHAR(50) NOT NULL,
        user_id INTEGER REFERENCES users(id),
        changes JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Defect History from TestRail
    await client.query(`
      CREATE TABLE IF NOT EXISTS defect_history (
        id SERIAL PRIMARY KEY,
        project_id INTEGER REFERENCES testrail_projects(project_id),
        case_id INTEGER,
        defect_type VARCHAR(100),
        severity VARCHAR(50),
        module VARCHAR(255),
        description TEXT,
        occurrence_count INTEGER DEFAULT 1,
        last_occurred_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Vector embeddings metadata table
    await client.query(`
      CREATE TABLE IF NOT EXISTS vector_embeddings (
        id SERIAL PRIMARY KEY,
        entity_type VARCHAR(50) NOT NULL,
        entity_id INTEGER NOT NULL,
        pinecone_id VARCHAR(255) UNIQUE NOT NULL,
        embedding_model VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(entity_type, entity_id)
      )
    `);

    // Create indexes
    await client.query('CREATE INDEX IF NOT EXISTS idx_generated_cases_session ON generated_test_cases(session_id)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_generated_cases_status ON generated_test_cases(status)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_testrail_cases_project ON testrail_test_cases(project_id)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_testrail_sections_project ON testrail_sections(project_id)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_defect_module ON defect_history(module)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_document_session ON document_uploads(session_id)');

    // Insert default admin user (admin@uncia.ai / Admin@123)
    const bcrypt = require('bcryptjs');
    const hashedPassword = await bcrypt.hash('Admin@123', 10);
    await client.query(`
      INSERT INTO users (email, password_hash, role)
      VALUES ('admin@uncia.ai', $1, 'admin')
      ON CONFLICT (email) DO NOTHING
    `, [hashedPassword]);

    // Insert default settings
    await client.query(`
      INSERT INTO settings (key, value)
      VALUES 
        ('testrail', '{"url": "", "username": "", "api_key": "", "enabled": false, "selected_projects": []}'::jsonb),
        ('ai', '{"claude_api_key": "", "model": "claude-sonnet-4-20250514", "temperature": 0.7, "max_tokens": 4000}'::jsonb)
      ON CONFLICT (key) DO NOTHING
    `);

    await client.query('COMMIT');
    console.log('✅ Database migrations completed successfully');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Migration failed:', error);
    throw error;
  } finally {
    client.release();
  }
};

module.exports = { createTables };

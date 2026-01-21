require('dotenv').config();
const { createTables } = require('./001_initial_schema');

const runMigrations = async () => {
  try {
    console.log('🚀 Starting database migrations...');
    await createTables();
    console.log('✅ All migrations completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration error:', error);
    process.exit(1);
  }
};

runMigrations();

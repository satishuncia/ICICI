const express = require('express');
const router = express.Router();
const { query } = require('../config/database');

// GET /api/dashboard/stats
router.get('/stats', async (req, res, next) => {
  try {
    // Get total test cases
    const totalCasesResult = await query('SELECT COUNT(*) FROM generated_test_cases');
    const totalCases = parseInt(totalCasesResult.rows[0].count);

    // Get status breakdown
    const statusResult = await query(`
      SELECT status, COUNT(*) as count
      FROM generated_test_cases
      GROUP BY status
    `);

    // Get recent sessions
    const recentSessionsResult = await query(`
      SELECT 
        du.session_id,
        du.filename,
        du.created_at,
        COUNT(gtc.id) as test_case_count
      FROM document_uploads du
      LEFT JOIN generated_test_cases gtc ON du.session_id = gtc.session_id
      GROUP BY du.session_id, du.filename, du.created_at
      ORDER BY du.created_at DESC
      LIMIT 5
    `);

    // Get synced projects
    const projectsResult = await query(`
      SELECT COUNT(*) FROM testrail_projects WHERE is_active = true
    `);

    res.json({
      totalTestCases: totalCases,
      statusBreakdown: statusResult.rows.reduce((acc, row) => {
        acc[row.status] = parseInt(row.count);
        return acc;
      }, {}),
      recentSessions: recentSessionsResult.rows,
      syncedProjects: parseInt(projectsResult.rows[0].count),
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

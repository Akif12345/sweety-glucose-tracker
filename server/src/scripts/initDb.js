const fs = require('fs');
const path = require('path');
const pool = require('../config/db');

async function initDb() {
  const sql = fs.readFileSync(path.join(__dirname, '../../db/schema.sql'), 'utf8');
  try {
    await pool.query(sql);
    console.log('Database schema is ready.');
  } catch (err) {
    console.error('Failed to initialise schema:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

initDb();
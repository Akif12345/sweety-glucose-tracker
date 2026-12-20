const fs = require('fs');
const path = require('path');
const pool = require('../../src/config/db');

// Make sure the schema exists, then start from empty tables
async function setupDb() {
  const sql = fs.readFileSync(path.join(__dirname, '../../db/schema.sql'), 'utf8');
  await pool.query(sql);
  await pool.query('TRUNCATE readings, users RESTART IDENTITY CASCADE');
}

async function closeDb() {
  await pool.end();
}

module.exports = { pool, setupDb, closeDb };
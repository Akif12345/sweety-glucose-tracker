const bcrypt = require('bcrypt');
const pool = require('../config/db');
const { SLOTS } = require('../constants');

const DEMO_USER = {
  name: 'Demo User',
  email: 'demo@example.com',
  password: 'Demo@1234',
};

// Typical mg/dl ranges per slot (fasting is lower than after meals)
const VALUE_RANGES = {
  morning: [82, 118],
  after_breakfast: [120, 185],
  after_lunch: [115, 175],
  after_dinner: [110, 170],
};

// Small deterministic random generator, so the seed data is the same on every run
function createRng(seed) {
  return function rng() {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function formatDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function buildReadings() {
  const rng = createRng(2026);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const start = new Date(today.getFullYear(), today.getMonth() - 1, 1); // 1st of previous month

  const readings = [];

  for (let d = new Date(start); d <= today; d.setDate(d.getDate() + 1)) {
    const isToday = d.getTime() === today.getTime();

    // Skip about 1 in 10 days, but always have something for today
    if (!isToday && rng() < 0.1) continue;

    // 50% of days have 4 readings, 30% have 3, 20% have 2
    const r = rng();
    let count = r < 0.5 ? 4 : r < 0.8 ? 3 : 2;
    if (isToday) count = Math.min(count, 2); // leave room to add more live in the demo

    // Pick which slots were recorded (shuffled, always keeping morning first when possible)
    const shuffled = [...SLOTS].sort(() => rng() - 0.5);
    const chosen = shuffled.slice(0, count);

    for (const slot of chosen) {
      const [lo, hi] = VALUE_RANGES[slot];
      readings.push({
        date: formatDate(d),
        slot,
        value: lo + Math.floor(rng() * (hi - lo + 1)),
      });
    }
  }

  return readings;
}

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Remove any previous demo user; their readings are deleted by ON DELETE CASCADE
    await client.query('DELETE FROM users WHERE LOWER(email) = $1', [DEMO_USER.email]);

    const passwordHash = await bcrypt.hash(DEMO_USER.password, 10);
    const userResult = await client.query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id',
      [DEMO_USER.name, DEMO_USER.email, passwordHash]
    );
    const userId = userResult.rows[0].id;

    const readings = buildReadings();
    for (const r of readings) {
      await client.query(
        'INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1, $2, $3, $4)',
        [userId, r.date, r.slot, r.value]
      );
    }

    await client.query('COMMIT');

    console.log(`Seeded ${readings.length} readings for ${DEMO_USER.email}`);
    console.log(`  from ${readings[0].date} to ${readings[readings.length - 1].date}`);
    console.log(`Login with  email: ${DEMO_USER.email}  password: ${DEMO_USER.password}`);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
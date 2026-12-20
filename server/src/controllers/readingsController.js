const pool = require('../config/db');
const { SLOT_SHORT_NAMES, MAX_READINGS_PER_DAY } = require('../constants');
const { validateReadingInput, isRealDate } = require('../validators/readingValidator');

const COLUMNS = 'id, reading_date AS date, slot, value, created_at, updated_at';

const SLOT_ORDER_SQL = `CASE slot
  WHEN 'morning' THEN 1
  WHEN 'after_breakfast' THEN 2
  WHEN 'after_lunch' THEN 3
  WHEN 'after_dinner' THEN 4
END`;

function duplicateMessage(slot) {
  const name = SLOT_SHORT_NAMES[slot];
  const article = /^[AEIOU]/i.test(name) ? 'an' : 'a';
  return `You already have ${article} ${name} reading for this date.`;
}

function parseId(param) {
  const id = Number(param);
  return Number.isInteger(id) && id > 0 ? id : null;
}

const NOT_FOUND = { error: 'Reading not found.' };

async function createReading(req, res, next) {
  try {
    const { error, data } = validateReadingInput(req.body);
    if (error) return res.status(400).json({ error });

    // Max 4 per day (checked before duplicates, see README notes)
    const countResult = await pool.query(
      'SELECT COUNT(*)::int AS count FROM readings WHERE user_id = $1 AND reading_date = $2',
      [req.user.id, data.date]
    );
    if (countResult.rows[0].count >= MAX_READINGS_PER_DAY) {
      return res.status(400).json({ error: 'You can add only 4 readings per day.' });
    }

    const result = await pool.query(
      `INSERT INTO readings (user_id, reading_date, slot, value)
       VALUES ($1, $2, $3, $4)
       RETURNING ${COLUMNS}`,
      [req.user.id, data.date, data.slot, data.value]
    );
    res.status(201).json({ reading: result.rows[0] });
  } catch (err) {
    // Unique constraint (user_id, reading_date, slot): also protects against race conditions
    if (err.code === '23505') {
      const slot = req.body && req.body.slot;
      return res.status(409).json({ error: duplicateMessage(slot) });
    }
    next(err);
  }
}

async function listReadings(req, res, next) {
  try {
    const { date, from, to } = req.query;
    const conditions = ['user_id = $1'];
    const params = [req.user.id];

    for (const [name, val, op] of [
      ['date', date, '='],
      ['from', from, '>='],
      ['to', to, '<='],
    ]) {
      if (val === undefined) continue;
      if (!isRealDate(val)) {
        return res.status(400).json({ error: `Invalid "${name}" date. Use YYYY-MM-DD.` });
      }
      params.push(val);
      conditions.push(`reading_date ${op} $${params.length}`);
    }

    const result = await pool.query(
      `SELECT ${COLUMNS} FROM readings
       WHERE ${conditions.join(' AND ')}
       ORDER BY reading_date DESC, ${SLOT_ORDER_SQL}`,
      params
    );
    res.json({ readings: result.rows });
  } catch (err) {
    next(err);
  }
}

async function getReading(req, res, next) {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json(NOT_FOUND);

    const result = await pool.query(
      `SELECT ${COLUMNS} FROM readings WHERE id = $1 AND user_id = $2`,
      [id, req.user.id]
    );
    if (!result.rows[0]) return res.status(404).json(NOT_FOUND);
    res.json({ reading: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

async function updateReading(req, res, next) {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json(NOT_FOUND);

    const { error, data } = validateReadingInput(req.body);
    if (error) return res.status(400).json({ error });

    const result = await pool.query(
      `UPDATE readings
       SET reading_date = $1, slot = $2, value = $3, updated_at = NOW()
       WHERE id = $4 AND user_id = $5
       RETURNING ${COLUMNS}`,
      [data.date, data.slot, data.value, id, req.user.id]
    );
    if (!result.rows[0]) return res.status(404).json(NOT_FOUND);
    res.json({ reading: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      const slot = req.body && req.body.slot;
      return res.status(409).json({ error: duplicateMessage(slot) });
    }
    next(err);
  }
}

async function deleteReading(req, res, next) {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json(NOT_FOUND);

    const result = await pool.query(
      'DELETE FROM readings WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, req.user.id]
    );
    if (!result.rows[0]) return res.status(404).json(NOT_FOUND);
    res.json({ message: 'Reading deleted.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createReading,
  listReadings,
  getReading,
  updateReading,
  deleteReading,
};
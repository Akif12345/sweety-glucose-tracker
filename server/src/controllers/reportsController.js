const pool = require('../config/db');
const { SLOTS, SLOT_LABELS } = require('../constants');
const { isRealDate, todayString } = require('../validators/readingValidator');
const { getRange } = require('../utils/dateRanges');

async function getStats(userId, from, to) {
  const result = await pool.query(
    `SELECT COUNT(*)::int AS count,
            MAX(value)    AS highest,
            MIN(value)    AS lowest,
            ROUND(AVG(value), 1) AS average
     FROM readings
     WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3`,
    [userId, from, to]
  );
  const row = result.rows[0];
  return {
    count: row.count,
    highest: row.highest,
    lowest: row.lowest,
    average: row.average === null ? null : Number(row.average),
  };
}

async function getDailyReadings(userId, date) {
  const result = await pool.query(
    'SELECT id, slot, value FROM readings WHERE user_id = $1 AND reading_date = $2',
    [userId, date]
  );
  return result.rows
    .map((r) => ({ ...r, label: SLOT_LABELS[r.slot] }))
    .sort((a, b) => SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot));
}

function buildReportHandler(type) {
  return async (req, res, next) => {
    try {
      const today = todayString();
      const date = req.query.date === undefined ? today : req.query.date;

      if (!isRealDate(date)) {
        return res.status(400).json({ error: 'Please select a valid date.' });
      }
      if (date > today) {
        return res.status(400).json({ error: 'Date cannot be in the future.' });
      }

      const { from, to } = getRange(type, date);
      const stats = await getStats(req.user.id, from, to);

      const report = { type, selectedDate: date, from, to, ...stats };
      if (type === 'daily') {
        report.readings = await getDailyReadings(req.user.id, date);
      }

      res.json({ report });
    } catch (err) {
      next(err);
    }
  };
}

module.exports = {
  dailyReport: buildReportHandler('daily'),
  monthToDateReport: buildReportHandler('month-to-date'),
  monthlyReport: buildReportHandler('monthly'),
};
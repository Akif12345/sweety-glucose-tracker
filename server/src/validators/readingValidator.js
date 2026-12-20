const { SLOTS, MIN_VALUE, MAX_VALUE } = require('../constants');

// Today's date as YYYY-MM-DD in the server's LOCAL timezone
function todayString(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// True only for real calendar dates in YYYY-MM-DD format (rejects 2026-02-30)
function isRealDate(str) {
  if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const [y, m, d] = str.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

function validateReadingInput(body, today = todayString()) {
  const { date, slot, value } = body || {};

  if (!isRealDate(date)) {
    return { error: 'Please select a valid date.' };
  }
  if (date > today) {
    return { error: 'Date cannot be in the future.' };
  }
  if (!SLOTS.includes(slot)) {
    return { error: 'Please select a time slot.' };
  }

  if (value === undefined || value === null || String(value).trim() === '') {
    return { error: 'Please enter a glucose value.' };
  }

  // Accept numbers (120) and digit-only strings ("120"); reject 12.5, "abc", "1e2"
  let num;
  if (typeof value === 'number') {
    num = value;
  } else {
    const trimmed = String(value).trim();
    num = /^\d+$/.test(trimmed) ? Number(trimmed) : NaN;
  }
  if (!Number.isInteger(num) || num < MIN_VALUE || num > MAX_VALUE) {
    return { error: `Value must be between ${MIN_VALUE} and ${MAX_VALUE} mg/dl.` };
  }

  return { data: { date, slot, value: num } };
}

module.exports = { validateReadingInput, isRealDate, todayString };
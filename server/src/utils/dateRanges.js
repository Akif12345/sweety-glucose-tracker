function toDateString(dt) {
  return dt.toISOString().slice(0, 10);
}

// dateStr is a valid 'YYYY-MM-DD'. Returns { from, to } (both inclusive).
function getRange(type, dateStr) {
  const [year, month] = dateStr.split('-').map(Number);

  switch (type) {
    case 'daily':
      return { from: dateStr, to: dateStr };

    case 'month-to-date':
      return {
        from: toDateString(new Date(Date.UTC(year, month - 1, 1))),
        to: dateStr,
      };

    case 'monthly':
      // The whole previous month. JS handles January -> December of last year.
      return {
        from: toDateString(new Date(Date.UTC(year, month - 2, 1))),
        to: toDateString(new Date(Date.UTC(year, month - 1, 0))), // day 0 = last day of previous month
      };

    default:
      throw new Error(`Unknown report type: ${type}`);
  }
}

module.exports = { getRange };
const { getRange } = require('../../src/utils/dateRanges');

describe('getRange', () => {
  test('daily is just the selected date', () => {
    expect(getRange('daily', '2026-10-15')).toEqual({ from: '2026-10-15', to: '2026-10-15' });
  });

  test('month-to-date runs from the 1st to the selected date', () => {
    expect(getRange('month-to-date', '2026-10-15')).toEqual({ from: '2026-10-01', to: '2026-10-15' });
  });

  test('monthly is the whole previous month', () => {
    expect(getRange('monthly', '2026-10-15')).toEqual({ from: '2026-09-01', to: '2026-09-30' });
  });

  test('monthly in January rolls back to December of the previous year', () => {
    expect(getRange('monthly', '2026-01-15')).toEqual({ from: '2025-12-01', to: '2025-12-31' });
  });

  test('monthly handles a leap-year February', () => {
    expect(getRange('monthly', '2024-03-15')).toEqual({ from: '2024-02-01', to: '2024-02-29' });
  });

  test('monthly handles a 31-day previous month', () => {
    expect(getRange('monthly', '2026-12-20')).toEqual({ from: '2026-11-01', to: '2026-11-30' });
  });

  test('throws on an unknown report type', () => {
    expect(() => getRange('weekly', '2026-10-15')).toThrow();
  });
});
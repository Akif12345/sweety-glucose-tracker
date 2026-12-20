const request = require('supertest');
const app = require('../../src/app');
const { setupDb, closeDb } = require('../helpers/db');
const { registerUser, addReading, getReport } = require('../helpers/api');

let token;
let otherToken;

beforeAll(async () => {
  await setupDb();
  token = (await registerUser('reports@example.com')).token;
  otherToken = (await registerUser('empty@example.com')).token;

  // Selected date in the tests is 2026-10-15
  const readings = [
    ['2026-08-31', 'morning', 50],        // before previous month: excluded everywhere
    ['2026-09-01', 'morning', 200],       // first day of previous month: included in monthly
    ['2026-09-15', 'morning', 101],
    ['2026-09-30', 'morning', 100],       // last day of previous month: included in monthly
    ['2026-10-01', 'morning', 120],       // first day of month: included in month-to-date
    ['2026-10-15', 'after_lunch', 160],   // added before 'morning' to test slot ordering
    ['2026-10-15', 'morning', 140],
    ['2026-10-16', 'morning', 300],       // after selected date: excluded from month-to-date
  ];
  for (const [date, slot, value] of readings) {
    const res = await addReading(token, date, slot, value);
    expect(res.status).toBe(201);
  }
});
afterAll(closeDb);

describe('daily report', () => {
  test('summarises the selected date and lists readings in slot order', async () => {
    const res = await getReport(token, 'daily', '2026-10-15');
    expect(res.status).toBe(200);
    expect(res.body.report).toMatchObject({
      from: '2026-10-15',
      to: '2026-10-15',
      count: 2,
      highest: 160,
      lowest: 140,
      average: 150,
    });
    expect(res.body.report.readings.map((r) => r.slot)).toEqual(['morning', 'after_lunch']);
    expect(res.body.report.readings[0].label).toBe('Morning (fasting)');
  });

  test('returns an empty report when there are no readings', async () => {
    const res = await getReport(token, 'daily', '2026-03-10');
    expect(res.body.report).toMatchObject({
      count: 0,
      highest: null,
      lowest: null,
      average: null,
      readings: [],
    });
  });
});

describe('month-to-date report', () => {
  test('covers the 1st up to and including the selected date', async () => {
    const res = await getReport(token, 'month-to-date', '2026-10-15');
    expect(res.body.report).toMatchObject({
      from: '2026-10-01',
      to: '2026-10-15',
      count: 3,
      highest: 160,
      lowest: 120,
      average: 140,
    });
  });
});

describe('monthly report', () => {
  test('covers the whole previous month and rounds the average to 1 decimal', async () => {
    const res = await getReport(token, 'monthly', '2026-10-15');
    expect(res.body.report).toMatchObject({
      from: '2026-09-01',
      to: '2026-09-30',
      count: 3,
      highest: 200,
      lowest: 100,
      average: 133.7,
    });
  });
});

describe('report rules', () => {
  test('only includes the logged-in user\'s readings', async () => {
    const res = await getReport(otherToken, 'monthly', '2026-10-15');
    expect(res.body.report.count).toBe(0);
  });

  test('rejects a future date', async () => {
    const res = await getReport(token, 'daily', '2999-01-01');
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Date cannot be in the future.');
  });

  test('rejects an invalid date', async () => {
    const res = await getReport(token, 'daily', '2026-02-30');
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Please select a valid date.');
  });

  test('requires authentication', async () => {
    const res = await request(app).get('/api/reports/daily');
    expect(res.status).toBe(401);
  });
});
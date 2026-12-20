const request = require('supertest');
const app = require('../../src/app');
const { setupDb, closeDb } = require('../helpers/db');
const { registerUser, addReading } = require('../helpers/api');

let token;
let otherToken;
let firstReadingId;

const auth = (t) => ({ Authorization: `Bearer ${t}` });

beforeAll(async () => {
  await setupDb();
  token = (await registerUser('one@example.com')).token;
  otherToken = (await registerUser('two@example.com')).token;
});
afterAll(closeDb);

describe('creating readings', () => {
  test('creates a reading and returns the date unchanged', async () => {
    const res = await addReading(token, '2026-01-10', 'morning', 95);
    expect(res.status).toBe(201);
    expect(res.body.reading).toMatchObject({ date: '2026-01-10', slot: 'morning', value: 95 });
    firstReadingId = res.body.reading.id;
  });

  test('rejects a missing value', async () => {
    const res = await request(app)
      .post('/api/readings')
      .set(auth(token))
      .send({ date: '2026-01-10', slot: 'after_lunch' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Please enter a glucose value.');
  });

  test.each([39, 601, 12.5])('rejects value %p', async (value) => {
    const res = await addReading(token, '2026-01-10', 'after_lunch', value);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Value must be between 40 and 600 mg/dl.');
  });

  test('rejects a future date', async () => {
    const res = await addReading(token, '2999-01-01', 'morning', 100);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Date cannot be in the future.');
  });

  test('rejects a second reading for the same slot and date', async () => {
    const res = await addReading(token, '2026-01-10', 'morning', 100);
    expect(res.status).toBe(409);
    expect(res.body.error).toBe('You already have a Morning reading for this date.');
  });

  test('rejects a fifth reading on the same day', async () => {
    for (const slot of ['morning', 'after_breakfast', 'after_lunch', 'after_dinner']) {
      const ok = await addReading(token, '2026-01-11', slot, 100);
      expect(ok.status).toBe(201);
    }
    const res = await addReading(token, '2026-01-11', 'morning', 100);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('You can add only 4 readings per day.');
  });

  test('requires authentication', async () => {
    const res = await request(app).post('/api/readings').send({});
    expect(res.status).toBe(401);
  });
});

describe('listing, editing and deleting', () => {
  test('lists only the logged-in user\'s readings', async () => {
    const mine = await request(app).get('/api/readings').set(auth(token));
    expect(mine.body.readings.length).toBe(5);

    const theirs = await request(app).get('/api/readings').set(auth(otherToken));
    expect(theirs.body.readings).toEqual([]);
  });

  test('filters by date', async () => {
    const res = await request(app).get('/api/readings').query({ date: '2026-01-10' }).set(auth(token));
    expect(res.body.readings.length).toBe(1);
  });

  test('edits a reading', async () => {
    const res = await request(app)
      .put(`/api/readings/${firstReadingId}`)
      .set(auth(token))
      .send({ date: '2026-01-10', slot: 'morning', value: 110 });
    expect(res.status).toBe(200);
    expect(res.body.reading.value).toBe(110);
  });

  test('applies the same validation when editing', async () => {
    const res = await request(app)
      .put(`/api/readings/${firstReadingId}`)
      .set(auth(token))
      .send({ date: '2026-01-10', slot: 'morning', value: 5 });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Value must be between 40 and 600 mg/dl.');
  });

  test('another user cannot read, edit or delete it (404)', async () => {
    const get = await request(app).get(`/api/readings/${firstReadingId}`).set(auth(otherToken));
    const put = await request(app)
      .put(`/api/readings/${firstReadingId}`)
      .set(auth(otherToken))
      .send({ date: '2026-01-10', slot: 'morning', value: 200 });
    const del = await request(app).delete(`/api/readings/${firstReadingId}`).set(auth(otherToken));
    expect([get.status, put.status, del.status]).toEqual([404, 404, 404]);
  });

  test('deletes a reading', async () => {
    const del = await request(app).delete(`/api/readings/${firstReadingId}`).set(auth(token));
    expect(del.status).toBe(200);
    const get = await request(app).get(`/api/readings/${firstReadingId}`).set(auth(token));
    expect(get.status).toBe(404);
  });
});
describe('pagination', () => {
  test('returns pagination details with sensible defaults', async () => {
    const res = await request(app).get('/api/readings').set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.pagination).toEqual({ page: 1, limit: 20, total: 4, totalPages: 1 });
  });

  test('splits results across pages in a stable order', async () => {
    const first = await request(app)
      .get('/api/readings')
      .query({ page: 1, limit: 3 })
      .set(auth(token));
    expect(first.body.readings.map((r) => r.slot)).toEqual([
      'morning',
      'after_breakfast',
      'after_lunch',
    ]);
    expect(first.body.pagination.totalPages).toBe(2);

    const second = await request(app)
      .get('/api/readings')
      .query({ page: 2, limit: 3 })
      .set(auth(token));
    expect(second.body.readings.map((r) => r.slot)).toEqual(['after_dinner']);
  });

  test('returns an empty page past the end', async () => {
    const res = await request(app)
      .get('/api/readings')
      .query({ page: 5, limit: 3 })
      .set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.readings).toEqual([]);
  });

  test.each([{ page: 0 }, { page: 'abc' }, { limit: 0 }, { limit: 101 }])(
    'rejects invalid paging %p',
    async (query) => {
      const res = await request(app).get('/api/readings').query(query).set(auth(token));
      expect(res.status).toBe(400);
    }
  );
});
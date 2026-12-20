const request = require('supertest');
const app = require('../../src/app');
const { pool, setupDb, closeDb } = require('../helpers/db');

beforeAll(setupDb);
afterAll(closeDb);

const newUser = { name: 'Akif', email: 'akif@example.com', password: 'password123' };

describe('POST /api/auth/register', () => {
  test('creates a user and returns a token', async () => {
    const res = await request(app).post('/api/auth/register').send(newUser);
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user).toEqual({ id: expect.any(Number), name: 'Akif', email: 'akif@example.com' });
    expect(res.body.user.password_hash).toBeUndefined();
  });

  test('stores a bcrypt hash, never the plain password', async () => {
    const { rows } = await pool.query('SELECT password_hash FROM users WHERE email = $1', [newUser.email]);
    expect(rows[0].password_hash).not.toBe(newUser.password);
    expect(rows[0].password_hash).toMatch(/^\$2[aby]\$/);
  });

  test('rejects a duplicate email, ignoring case', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...newUser, email: 'AKIF@example.com' });
    expect(res.status).toBe(409);
    expect(res.body.error).toBe('An account with this email already exists.');
  });

  test('rejects a short password', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...newUser, email: 'short@example.com', password: '123' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Password must be at least 8 characters.');
  });

  test('rejects an invalid email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...newUser, email: 'not-an-email' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Please enter a valid email address.');
  });
});

describe('POST /api/auth/login', () => {
  test('logs in with correct credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: newUser.email, password: newUser.password });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  test('rejects a wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: newUser.email, password: 'wrongpassword' });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid email or password.');
  });

  test('gives the same error for an unknown email', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'password123' });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid email or password.');
  });
});

describe('GET /api/auth/me', () => {
  test('requires a token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  test('returns the logged-in user', async () => {
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: newUser.email, password: newUser.password });
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${login.body.token}`);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(newUser.email);
  });
});
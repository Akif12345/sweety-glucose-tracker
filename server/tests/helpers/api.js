const request = require('supertest');
const app = require('../../src/app');

async function registerUser(email, name = 'Test User') {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name, email, password: 'password123' });
  return { token: res.body.token, user: res.body.user };
}

function addReading(token, date, slot, value) {
  return request(app)
    .post('/api/readings')
    .set('Authorization', `Bearer ${token}`)
    .send({ date, slot, value });
}

function getReport(token, type, date) {
  return request(app)
    .get(`/api/reports/${type}`)
    .query({ date })
    .set('Authorization', `Bearer ${token}`);
}

module.exports = { registerUser, addReading, getReport };
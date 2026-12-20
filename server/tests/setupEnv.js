require('dotenv').config();

const testUrl = process.env.TEST_DATABASE_URL;

if (!testUrl) {
  throw new Error('TEST_DATABASE_URL is not set in .env');
}
// Safety guard: never run tests against a database that isn't clearly a test one
if (!/_test(\?.*)?$/.test(testUrl)) {
  throw new Error('TEST_DATABASE_URL must point to a database whose name ends with _test');
}

process.env.DATABASE_URL = testUrl;
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret';
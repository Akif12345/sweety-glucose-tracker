# Sweety – Blood Glucose Tracker

Sweety is a small web app where a person with diabetes records up to 4 blood glucose readings a day (in mg/dl) and views daily, month-to-date and monthly reports.

**Stack:** Node.js + Express API, PostgreSQL, React (Vite). Tests with Jest and Supertest.

## Features
- A line chart of the month's readings (one line per time slot) under the month-to-date report.
- Sign up and log in (passwords hashed with bcrypt, sessions with JWT). Each user only ever sees their own readings.
- Add, view, edit and delete readings: a date, one of 4 time slots (Morning (fasting), After breakfast, After lunch, After dinner) and a value in mg/dl.
- Validation with clear messages in the UI (see the table below). The server enforces every rule; the client checks the same rules for instant feedback.
- Reports with highest, lowest, average (1 decimal) and number of readings, plus a friendly empty state:
  - **Daily**: the selected date, listing each reading with its slot
  - **Month-to-date**: the 1st of the month up to the selected date
  - **Monthly**: the whole previous month

## Validation rules

| Rule | Message |
|---|---|
| Value is required | Please enter a glucose value. |
| Whole number from 40 to 600 | Value must be between 40 and 600 mg/dl. |
| One reading per slot per day | You already have an After lunch reading for this date. |
| Maximum 4 readings per day | You can add only 4 readings per day. |
| Date cannot be in the future | Date cannot be in the future. |

## Project structure

```
sweety-glucose-tracker/
├── client/                   React (Vite) frontend
│   └── src/
│       ├── api.js            fetch wrapper (adds the token, readable errors)
│       ├── AuthContext.jsx   login / register / logout and session restore
│       ├── AuthPage.jsx      login and register screen
│       ├── ReadingsPage.jsx  daily slot list, edit and delete
│       ├── ReadingForm.jsx   add / edit form with validation
│       ├── ReportsPage.jsx   daily, month-to-date and monthly reports
│       └── constants.js, utils.js, validation.js
└── server/
    ├── db/schema.sql         tables and constraints
    ├── src/
    │   ├── app.js, server.js, constants.js
    │   ├── config/db.js
    │   ├── controllers/      auth, readings, reports
    │   ├── middleware/auth.js
    │   ├── routes/
    │   ├── validators/       reading validation rules
    │   ├── utils/            report date ranges
    │   └── scripts/          initDb.js, seed.js
    └── tests/                unit/, integration/, helpers/
```

## Getting started

### Prerequisites

- Node.js 20.19 or newer (developed on Node 22)
- PostgreSQL (any recent version) and its `psql` command-line tool

### 1. Clone

```bash
git clone https://github.com/Akif12345/sweety-glucose-tracker.git
cd sweety-glucose-tracker
```

### 2. Set up the database

Create two empty databases: one for the app, one for the tests.

```bash
psql -U postgres -c "CREATE DATABASE sweety;"
psql -U postgres -c "CREATE DATABASE sweety_test;"
```

### 3. Set up and run the server

```bash
cd server
npm install
```

Copy the example env file and fill in your values (Windows: `copy .env.example .env`):

```bash
cp .env.example .env
```

| Variable | Meaning |
|---|---|
| `PORT` | Port for the API (default 5000) |
| `DATABASE_URL` | Connection string for the app database |
| `TEST_DATABASE_URL` | Connection string for the test database (its name must end in `_test`) |
| `JWT_SECRET` | Secret used to sign tokens. Generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `JWT_EXPIRES_IN` | Token lifetime, for example `1d` |

If your database password contains special characters such as `@` or `#`, URL-encode them in the connection string (`@` becomes `%40`).

Create the tables, optionally load the demo data, and start the API:

```bash
npm run db:init     # creates the tables (safe to run again)
npm run db:seed     # optional: demo user with sample readings
npm run dev         # API on http://localhost:5000
```

Check it is up: http://localhost:5000/api/health should return `{"status":"ok","database":"connected"}`.

### 4. Run the client

In a second terminal:

```bash
cd client
npm install
npm run dev         # app on http://localhost:5173
```

The Vite dev server proxies `/api` to `http://localhost:5000`, so keep the server running.

### 5. Demo account

After `npm run db:seed` you can log in with:

- Email: `demo@example.com`
- Password: `Demo@1234`

The seed creates readings from the 1st of the previous month up to today, so all three reports have data. Some days are skipped and some have fewer than 4 readings on purpose. Running the seed again resets the demo user's data.

### 6. Run the tests

```bash
cd server
npm test
```

Unit tests cover the validation rules and report date ranges. Integration tests run the real API against the `sweety_test` database and cover auth, the readings rules (duplicate slot, max 4 per day, future date, ownership) and all three reports. The test setup refuses to run against a database whose name does not end in `_test`, so your app data is never touched.

## API overview

All routes except register, login and health need the header `Authorization: Bearer <token>`. Errors are returned as `{ "error": "message" }`.

| Method | Path | Description |
|---|---|---|
| POST | `/api/auth/register` | Body: `name`, `email`, `password`. Returns `token` and `user` |
| POST | `/api/auth/login` | Body: `email`, `password`. Returns `token` and `user` |
| GET | `/api/auth/me` | The logged-in user |
| POST | `/api/readings` | Body: `date` (YYYY-MM-DD), `slot`, `value` |
| GET | `/api/readings` | Your readings. Optional `?date=` or `?from=&to=` |
| GET | `/api/readings` | Your readings, newest first, paginated with `?page=1&limit=20` (limit max 100). Optional `?date=` or `?from=&to=` filters. Returns `readings` and `pagination` (`page`, `limit`, `total`, `totalPages`) |
| PUT | `/api/readings/:id` | Edit a reading (same body and validation as create) |
| DELETE | `/api/readings/:id` | Delete a reading |
| GET | `/api/reports/daily?date=` | Stats for the date, plus the readings with their slots |
| GET | `/api/reports/month-to-date?date=` | Stats from the 1st of the month up to the date |
| GET | `/api/reports/monthly?date=` | Stats for the whole previous month |
| GET | `/api/health` | Server and database status |

Slot values: `morning`, `after_breakfast`, `after_lunch`, `after_dinner`. If `date` is omitted on a report, today is used.

## Notes

### Assumptions

- **Check order:** the "max 4 per day" rule is checked before the "one reading per slot" rule. With 4 slots, a full day would otherwise always report a duplicate slot and the max-4 message could never appear.
- **Future dates:** compared against the current date in the server's local timezone (the browser's local date in the UI). DATE columns are returned as plain `YYYY-MM-DD` strings so timezones can never shift a day.
- **Values:** whole numbers only. A digit-only string such as `"120"` is accepted; `12.5` and `abc` are rejected.
- **Reports:** month-to-date includes the selected date. "Monthly" is the whole calendar month before the selected date's month. A future selected date is rejected, as it is for readings. Averages are rounded to 1 decimal in PostgreSQL. A period with no readings returns `count: 0` and `null` stats, and the UI shows an empty state.
- **Auth:** passwords must be 8 to 72 characters (bcrypt only uses the first 72 bytes). Emails are stored and compared case-insensitively. Login gives the same error for an unknown email and a wrong password, so it does not reveal which emails exist. The JWT lasts 1 day and is kept in `localStorage`; an expired token sends the user back to the login screen.
- **Ownership:** every query filters by the logged-in user. Another user's reading returns 404 rather than 403, so IDs do not leak.
- **Editing:** edits go through the same validation as new readings. In the UI the date is fixed while editing, and only the slot and value change.
- **Seed data:** generated with a fixed random seed relative to today's date, so it looks the same on every run.

### What I would improve with more time

- Frontend tests with React Testing Library for the reading form, and end-to-end tests of the main flows.
- Pagination on `GET /readings`, and a line chart of readings over the month.
- Docker Compose for PostgreSQL and the app, so setup is one command.
- Proper database migrations instead of a single `schema.sql`.
- Store the token in an httpOnly cookie (or add refresh tokens) instead of `localStorage`, and add rate limiting on login and security headers.
- Per-user timezones for "today", and an option to show values in mmol/L.
- A CI pipeline (GitHub Actions) that runs the tests on every push.
- An accessibility pass and a more polished UI.

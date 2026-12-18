# SpendWise

SpendWise is a MERN-stack personal finance and spending analytics MVP for tracking income and expenses in INR.

## Features

- Transaction CRUD, search, filtering, sorting, and CSV import preview
- Rule-based automatic transaction categorization
- Monthly budget creation, editing, deletion, and progress warnings
- Dashboard metrics, charts, category summaries, and recent transactions
- Period-filtered dashboard, analytics, and spending insights with refresh controls
- Rule-based unusual spending, budget alerts, and spending recommendations
- Email/password registration and login with account-isolated financial records
- HttpOnly sessions, profile updates, password changes, logout, and one-time expiring password reset links
- Transaction search, date and type filters, sorting, pagination, CSV preview/import, and current-page export
- Persistent light/dark appearance preference and responsive account/navigation menus
- Responsive React UI for desktop and mobile

## Tech Stack

- React, Vite, React Router, Axios, Recharts, Lucide, PapaParse
- Node.js, Express, Mongoose, MongoDB
- Zod, Helmet, CORS, Morgan
- Vitest and Supertest

## Setup

Requirements: Node.js 18+, npm, and MongoDB (local or hosted).

```bash
cd server
npm install
cp .env.example .env
npm run dev
```

In another terminal:

```bash
cd client
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173`. The API runs at `http://localhost:5000/api`.

Configure `server/.env`:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/spendwise
CLIENT_URL=http://localhost:5173
NODE_ENV=development
JWT_SECRET=replace_with_a_random_secret_at_least_32_characters
SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
```

Generate a signing secret locally with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` and place the output in `JWT_SECRET`. Do not commit `.env` or paste secrets into source files.
Alternatively, run `npm --prefix .\server run setup:auth` to create a random local secret without printing it. Restart the backend after creating it.

### Accounts and password recovery

- Register an account at `/register`. Passwords must contain at least 12 characters, including uppercase, lowercase, a number, and a symbol.
- Sessions use a 12-hour HttpOnly, SameSite=Strict cookie. Sign-in, registration, recovery, and password-change attempts are rate-limited; session lookup and logout do not consume that limit.
- Forgot-password requests return a generic response for registered and unregistered addresses. Actual mail delivery requires all SMTP settings above. If SMTP is missing, the endpoint responds that recovery is not configured; no reset token is logged or returned.
- SMTP reset links carry the random token in the URL fragment. Only a SHA-256 digest and one-hour expiry are stored in MongoDB. Resetting consumes the token atomically and invalidates existing sessions.
- Existing transaction and budget records without `userId` are left untouched and hidden from signed-in accounts. They are not automatically assigned to the first person who registers.
- The account menu links to Profile, Account Settings, Change Password, Appearance, and Help. Help is an in-app guide; this project does not configure an external support contact.

For Atlas databases created before account scoping, run the index migration once after deploying the new code:

```powershell
npm --prefix .\server run migrate:auth-indexes
```

It removes legacy global uniqueness indexes that conflict with per-account records and creates account-scoped indexes. It does not update or delete financial documents. Review the command and back up your database before running schema/index migrations.

For isolated demo data, set `DEMO_USER_EMAIL` and a strong `DEMO_USER_PASSWORD` in `server/.env`, then run `npm --prefix .\server run seed`. The seed script replaces only that account's demo transactions and budgets; it never claims or deletes unowned records. The demo password is configured locally and is not printed.

## Seed Fictional Data

The seed script belongs to the `server` package, not the project root. From the project root in PowerShell, configure the demo user as described above, then run:

```powershell
Set-Location .\server
npm run seed
```

Or run it without changing directories:

```powershell
npm --prefix .\server run seed
```

The script replaces only the configured account's documents in the MongoDB `Transaction` and `Budget` collections. Make sure `server\.env` contains a valid `MONGODB_URI` first.

## Tests

```bash
cd server
npm test
```

Tests exercise health, validation, import shape, and categorization without requiring production data.

## API Overview

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Health check |
| POST | `/api/auth/register` | Create account and start session |
| POST | `/api/auth/login` | Sign in |
| POST | `/api/auth/logout` | Sign out |
| GET | `/api/auth/me` | Current account |
| PATCH | `/api/auth/profile` | Update the account display name |
| POST | `/api/auth/change-password` | Change password and invalidate other sessions |
| POST | `/api/auth/forgot-password` | Request password reset email |
| POST | `/api/auth/reset-password` | Consume a reset link |
| GET/POST | `/api/transactions` | List/create transactions |
| GET/PUT/DELETE | `/api/transactions/:id` | Read/update/delete |
| POST | `/api/transactions/import` | Confirm parsed CSV rows |
| GET/POST | `/api/budgets` | List/create budgets |
| PUT/DELETE | `/api/budgets/:id` | Update/delete budgets |
| GET | `/api/analytics/overview` | Dashboard totals (optional `year` and `month`) |
| GET | `/api/analytics/monthly` | Monthly income and expenses (optional `year`) |
| GET | `/api/analytics/categories` | Category spending |
| GET | `/api/analytics/insights` | Unusual spending and alerts (optional `year` and `month`) |
| GET | `/api/analytics/budgets` | Budget progress for a selected period |

The app also provides `/analytics` and `/import` navigation routes; CSV Import opens the transaction file picker. The `/reports` route remains available.

## Calculation Notes

- Net savings = income - expenses.
- Savings rate = net savings / income, when income is greater than zero.
- MTD spending includes expense records from the selected calendar month (the current month by default).
- Unusual spending requires at least two prior months and compares the selected month against the mean of those actual monthly totals.
- Budget progress = actual category expense / monthly category limit.
- A budget warns at 80% and is at/over its limit at 100% or above.

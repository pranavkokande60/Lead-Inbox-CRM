# Harbor & Pine — Lead Inbox CRM

A full-stack customer enquiry website and private lead-management workspace.

## Architecture
- **Customer site:** `http://localhost:5173/` — public enquiry capture only.
- **Admin access:** `http://localhost:5173/admin/login` — the login page remains visible and the demo username and password are prefilled. Click **Sign in to workspace**; you do not need to type either value.
- **Admin workspace:** dashboard, lead inbox, lead details, team access and activity history.
- **API:** Express on port 4000; SQLite stores enquiries, staff, notes, reminders and activity events.

## Requirements
Node.js 20+ and npm.

## Setup
1. Extract the project and open its root folder in a terminal.
2. Install dependencies: `npm install`.
3. Copy `server/.env.example` to `server/.env`.
4. The login page is prefilled with the local demo credentials (`admin` / `ChangeMe123!`). Click **Sign in to workspace** to authenticate. You can change these values in `server/.env` and update the prefilled values in `client/src/App.jsx` to match.
5. Change `ADMIN_PASSWORD` and set `ADMIN_TOKEN_SECRET` to a random value of at least 32 characters before deployment.
6. Start both apps: `npm run dev`.

The Vite development server proxies `/api` requests to Express. Open `http://localhost:5173`.

## First administrator
The initial administrator is configured by `ADMIN_USERNAME` and `ADMIN_PASSWORD` in `server/.env` (defaults are for local demonstration only). The login page pre-fills the configured local demo credentials (`admin` / `ChangeMe123!`). The user must still click the sign-in button, and the backend verifies the credentials normally. For a clean local demo database, set `ALLOW_DESTRUCTIVE_SEED=true` in `server/.env` and run `npm run seed` once; this replaces existing lead records with 10 fictional sample enquiries and their initial activity entries. Turn the setting off again after seeding. Update `ADMIN_USERNAME` and `ADMIN_PASSWORD` in `server/.env` if you change the demo credentials, and update the initial values in `client/src/App.jsx` to keep the form prefilled consistently. The bootstrap administrator can open **Team & access** and create individual accounts for agents or additional administrators. New team passwords must be at least 10 characters and are stored using Node's salted scrypt password hashing.

## Team workflow
- Administrators can create team accounts, view all leads, assign a lead to an active teammate, and delete leads.
- Agents see only leads assigned to their account. They can update their assigned leads, add private notes and schedule follow-up reminders.
- Each staff member signs in using their own username and password.
- Lead details include a chronological activity timeline for enquiry receipt, stage changes, assignment, reminders and notes.

## API overview
Public: `POST /api/leads`, `POST /api/auth/login`.
Private: `GET /api/stats`, `GET /api/leads`, `GET /api/leads/:id`, `PATCH /api/leads/:id/stage`, `GET/POST /api/leads/:id/notes`, `GET /api/leads/:id/activities`, `PATCH /api/leads/:id/assignment`, `PATCH /api/leads/:id/follow-up`, `POST /api/leads/manual` (administrator-only), `GET/POST /api/team` and `PATCH /api/team/:id/status` (team management is administrator-only).

## Useful commands
- `npm run dev` — run client and server.
- `npm run build` — production-build the React frontend.
- `npm run seed` — reset and insert 10 fictional sample enquiries with activity history. Requires `ALLOW_DESTRUCTIVE_SEED=true` in `server/.env`.
- `npm run reset` — clear demo enquiries. Requires `ALLOW_DESTRUCTIVE_SEED=true` in `server/.env`. Never enable this in production.

## Security and reliability notes
- Failed login attempts are rate-limited (8 attempts per IP per 15 minutes); public enquiries are limited (8 per IP per 10 minutes). These in-memory limits are per server process; use a shared store for multi-instance deployments.
- Production startup/login requires explicit `ADMIN_USERNAME`, `ADMIN_PASSWORD` (12+ characters) and `ADMIN_TOKEN_SECRET` (32+ characters). Local demo defaults are not production credentials.
- CSV export neutralizes spreadsheet formula prefixes. Follow-up times are converted to/from the browser's local time; the browser sends an explicit UTC timestamp so server timezone differences do not shift the saved reminder.
- Team accounts can be deactivated/reactivated by an administrator. The final active administrator and the currently signed-in account cannot be deactivated.
- A 401 response clears the expired session and redirects the browser to the admin login page.
- Lead creation and its initial activity record are saved in one SQLite transaction.
- Seed/reset commands refuse to run unless `ALLOW_DESTRUCTIVE_SEED=true`; never set this in production.

## Production checklist
Use HTTPS, a strong unique `ADMIN_PASSWORD`, a random `ADMIN_TOKEN_SECRET` of 32+ characters, a persistent `DATABASE_PATH` volume, and a restrictive `CLIENT_ORIGIN`. Back up the SQLite database. Configure a shared rate-limit store if running multiple server instances. The local development defaults are not production credentials.

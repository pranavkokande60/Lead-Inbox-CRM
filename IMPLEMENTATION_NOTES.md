# Implementation Notes — Advanced Lead Inbox CRM

## Approach
A narrow end-to-end flow: a customer submits an enquiry, the API validates it and saves it in SQLite, and staff move it through New, Contacted and Qualified. Input is checked in the React forms and again on the server. Access is restricted by signed tokens and admin/agent roles. All records are fictional.

## Tools
React 18, Vite, React Router, Lucide icons; Node.js, Express, Zod; SQLite (better-sqlite3); npm workspaces; Git.

## Key features
Public enquiry form, dashboard counts, searchable and filterable inbox, pipeline board, lead details with stage changes, and CSV export.

## Separation of customer and staff experiences
- `/` is a public customer enquiry experience. It only submits a new enquiry.
- `/admin/login` is the private team sign-in page.
- `/admin` is the protected staff dashboard; customer visitors do not see the inbox.

## Advanced capabilities added
1. Individual staff accounts with unique username/email and scrypt-hashed passwords.
2. Admin and agent roles. Only administrators can create team accounts, assign leads and delete records.
3. Lead ownership assignment. Agents can see and work only with leads assigned to their account.
4. Follow-up date/time scheduling and a dashboard reminder list that marks overdue items.
5. Activity timeline for customer enquiry receipt, pipeline-stage changes, assignment changes, follow-up scheduling and internal notes.
6. Private notes remain attached to each lead and are available only to authorised staff.
7. SQLite schema migration adds owner and follow-up fields to older databases.

## Validation performed
- Node syntax checks passed for server controllers, middleware, database setup and routes.
- TypeScript JSX transpilation parser reported zero diagnostics for the React app.
- SQLite schema creation and legacy column migration SQL were checked with SQLite.
- Full npm install / Vite production build could not be completed in this environment because package installation timed out. Run the local install and build commands before deployment.

## Local setup
See README.md. Set a strong bootstrap admin password and a random 32+ character token secret in `server/.env`.

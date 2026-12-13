# Lead Inbox – validation report

## Source-level checks completed
- ZIP extracted successfully and project structure inspected.
- Backend JavaScript files passed `node --check`.
- React JSX passed TypeScript transpilation with zero syntax diagnostics.
- SQLite schema executed successfully in a clean SQLite database.
- Sample-data seed source contains exactly 10 fictional enquiry records.
- Admin login component remains a visible username/password form with `admin` and `ChangeMe123!` prefilled; the normal sign-in submit flow remains in place.
- Follow-up field conversion helper was added; browser converts the local `datetime-local` value to an ISO UTC timestamp before API submission, and server validates/stores that timestamp.
- CSV export now neutralizes spreadsheet formula prefixes.

## Runtime checks completed
- `npm install` and `npm run build` succeeded.
- Seed inserted 10 sample enquiries (4 New, 3 Contacted, 3 Qualified).
- Browser: admin sign-in with prefilled credentials, Add lead, and a stage change updating the timeline.
- API: invalid JSON returns 400, oversized body 413, phone without digits 400, repeated successful logins are not blocked.

The rest of the manual test plan below has not been run.

## Manual browser test plan
1. Open `/` and submit a customer enquiry; confirm success feedback.
2. Open `/admin/login`; confirm username/password are prefilled and login page remains visible; click Sign in.
3. Confirm dashboard total and stage counts update.
4. Open Lead inbox; confirm 10 seeded enquiries display.
5. Search by a sample name and filter each stage.
6. Open a lead detail; verify no runtime error and local follow-up time displays correctly.
7. Add an internal note and confirm it appears in notes and activity timeline.
8. Change stage and confirm dashboard counts update.
9. Set a follow-up time, save, refresh the detail page and verify the same local time remains visible.
10. Assign a lead to a test agent; log in as that agent and confirm only assigned leads are visible.
11. Deactivate the test agent and confirm their session is rejected; reactivate them.
12. Export CSV and inspect a value beginning with `=`, `+`, `-`, or `@` to confirm it is prefixed safely.
13. Attempt repeated login failures and confirm rate limiting returns HTTP 429.
14. Submit more than the allowed number of public enquiries from one IP and confirm rate limiting returns HTTP 429.
15. Delete a lead and confirm it disappears; verify a failed delete displays an error rather than an unhandled rejection.
16. Sign out, clear/expire the token and confirm protected pages redirect to login.

## Seeding 10 demo enquiries
Set `ALLOW_DESTRUCTIVE_SEED=true` in `server/.env`, run `npm run seed` from the project root, then set it back to `false`. Seeding replaces existing lead records and cascades their notes and activity history. Use only with a disposable demo database.

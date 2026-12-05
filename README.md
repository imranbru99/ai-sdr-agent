# AI SDR Agent

B2B sales development workspace. Reps research leads, run outreach sequences, and book meetings. Lead scores and first-touch drafts are computed locally. A database job queue is the hook for a future model.

The app is a Next.js 15 project with Prisma and SQLite. It does not call paid APIs and it does not use Redis.

Website: https://imrandev.bd

## Features

- **Pipeline.** Filter leads by status and score, then open a record that holds notes, emails, meetings, and sequence enrollment.
- **Companies.** Keep domain, industry, size, and country on the account. Size is one of the three inputs to the lead score.
- **Local score.** A deterministic score from 0 to 100 uses title seniority, company size, and source. It is stored on the lead and recalculated by the job queue.
- **First-touch draft.** One button writes a subject and body from the company, title, and pain point, and saves it as a draft you can edit.
- **Sequences.** Build email, call, and LinkedIn steps with a delay, then enroll a lead and track which step they are on.
- **Meetings.** Book a slot on a lead, mark it held, no-show, or cancelled, and see the week on the dashboard.
- **Roles.** Admin, staff, and rep permissions live in the database. Staff can run the console without editing roles or deleting users.
- **Job queue.** The Job table is the queue. Run it from the admin button or with npm run jobs. High scores of 80 and above write a notification.
- **Export.** Download the lead book as CSV, including company, score, source, and pain point.

## Install on Windows

Use Node.js 20 or newer and PowerShell.

```powershell
cd C:\Users\USER\Documents\future950\apps\ai-sdr-agent
copy .env.example .env
npm install
npx prisma db push
npx prisma db seed
npm run dev
```

Open http://localhost:3000.

`npm install` runs `prisma generate`. If the client is missing, run `npx prisma generate` yourself.

### Environment

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | SQLite URL. `file:./dev.db` is stored at `prisma/dev.db`. |
| `AUTH_SECRET` | HMAC secret for the session cookie. Use at least 32 characters. |
| `NEXT_PUBLIC_APP_URL` | Public origin for metadata, sitemap, and JSON-LD. |

`.env.example` lists the same keys. The checked-in `.env` is a local development file.

### Migrate and seed

This project uses SQLite and `prisma db push` rather than a hosted migration service.

```powershell
npx prisma db push
npx prisma db seed
```

`db push` creates or updates `prisma/dev.db` from `prisma/schema.prisma`. The seed resets workspace data and loads the demo accounts, pipeline, blog, and pricing.

### Development and production

```powershell
npm run dev
npm run build
npm run start
npm run jobs
```

- `npm run dev` starts the Next.js dev server.
- `npm run build` then `npm run start` runs the production server.
- `npm run jobs` processes pending rows in the `Job` table. The admin job monitor has the same processor behind **Run pending jobs**.

Do not point production at the sample `AUTH_SECRET`. Generate a new one.

## Credentials

| Role | Email | Password |
| --- | --- | --- |
| ADMIN | admin@sdragent.test | Admin12345! |
| STAFF | staff@sdragent.test | Staff12345! |
| USER | user@sdragent.test | User12345! |

New registrations join as USER. Staff can create users and cannot delete users or edit roles. Admins can.

## Structure

```text
prisma/schema.prisma     Data model
prisma/seed.ts           Demo data
scripts/process-jobs.ts  Queue processor
src/app/(marketing)      Public site
src/app/(workspace)      Rep desk
src/app/admin            Admin console
src/lib/scoring.ts       Local lead score
src/lib/draft.ts         First-touch template
src/lib/jobs.ts          Queue and notifications
src/middleware.ts        Session gate
```

Public routes: `/`, `/about`, `/features`, `/pricing`, `/blog`, `/blog/[slug]`, `/contact`, `/login`, `/register`, `/privacy`, `/terms`.

Desk routes: `/dashboard`, `/leads`, `/companies`, `/sequences`, `/meetings`, `/notifications`, `/profile`, `/settings`.

Admin routes live under `/admin` for users, roles, pipeline records, jobs, audit, settings, blog, media, notifications, testimonials, pricing, and the contact inbox.

`/forbidden` is the 403 screen. Unknown URLs use the 404 screen. Unexpected failures use the 500 error screen.

## Scoring, drafts, and the queue

`computeLeadScore` weights title seniority (45%), company size (35%), and source (20%), then stores an integer from 0 to 100.

Creating or saving a lead writes that score immediately and enqueues a `LEAD_SCORE` job unless one is already pending. The processor recalculates the score. When the result is 80 or higher, it writes a notification for the lead owner and for admins who have high-score alerts on.

**Draft first email** fills company, title, and pain point from the lead, signs the current user, and saves an `OutreachEmail` with status `draft`. Marking it sent or replied updates the lead stage. This build does not deliver email.

Feature flags live in the `Setting` table:

- `aiScoringEnabled` hides the score badge and the score filter when `false`.
- `aiDraftsEnabled` hides the draft button when `false`.

Change them at `/admin/settings`.

## Future model

Keep the `Job` table as the queue. A later model should run inside `scoreLeadAndNotify` or behind `draftFirstTouch`, then write the same `Lead.score` and `OutreachEmail` rows. Do not add a second queue. No Redis, and no paid API, belongs in this build. The processor entry points stay `npm run jobs` and the admin button.

## License

MIT. See [LICENSE](LICENSE).

## Contact

Imran Ahmed
Email: me@imrandev.bd
GitHub: https://github.com/imranbru99

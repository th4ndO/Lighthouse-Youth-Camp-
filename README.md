# Lighthouse Youth Camp

Website and installable web app for Lighthouse Youth Camp (Lighthouse Christian
Centre, Pretoria). Spec: [`docs/BRIEF.md`](docs/BRIEF.md). Missing content:
[`TODO-CONTENT.md`](TODO-CONTENT.md). Leader how-tos: [`ADMIN-GUIDE.md`](ADMIN-GUIDE.md).

Next.js 15 (App Router), React 19, TypeScript, Tailwind, Supabase (database, auth,
file storage, realtime), Vercel (hosting and the daily cron job).

## Run locally
```bash
npm install
cp .env.example .env.local   # optional: without Supabase keys the site shows SAMPLE data
npm test                     # unit tests
npm run dev
```
Without Supabase the public site runs on clearly marked SAMPLE data, forms say
"SAMPLE preview: nothing was saved", and `/admin` says "Admin not connected".
To preview the live programme on sample data, add `?at=2027-01-23T10:00` (SAST) to a
programme URL to freeze the clock.

## Connect Supabase
1. Create a Supabase project (region: closest to South Africa).
2. Apply `supabase/migrations/*.sql` in order (SQL editor or `supabase db push`).
3. Optional for previews: run `supabase/seed.sql` (sample data, clearly marked).
4. Put the URL, anon key and service role key in `.env.local` and in Vercel.
5. Create the first admin: see `supabase/README.md`.

## Deploy (Vercel)
1. Import the repo at vercel.com/new (framework: Next.js).
2. Add the env vars from `.env.example` (Project → Settings → Environment Variables).
   `CRON_SECRET` is needed for the daily job at 07:00 SAST (`vercel.json`).
3. Every pushed branch gets a preview URL; `main` is production.

## Email
Every email is written to the `email_outbox` table and shown in Admin → Emails. Emails are
only really sent when `RESEND_API_KEY` and `EMAIL_FROM` are set (Resend has a free tier;
the sending domain must be verified). Until then nothing reaches real people. Once an
email is really sent, the private links in the stored copy are blanked out.

## Local testing (database, e2e)
Tests need a local Supabase. With the Supabase CLI:
```bash
supabase start                                   # prints the local URL and keys
supabase db reset                                # applies migrations + seed.sql
psql "$(supabase status -o env | grep DB_URL | cut -d= -f2- | tr -d '"')" -f tests/e2e/fixtures.sql
# .env.local: the local NEXT_PUBLIC_SUPABASE_URL, anon key, service role key,
#             NEXT_PUBLIC_SITE_URL=http://localhost:3123
npm run build && npx next start -p 3123 &
set -a && . ./.env.local && set +a && npx playwright test --trace off
TEST_SUPABASE_URL=... TEST_SUPABASE_ANON_KEY=... TEST_SUPABASE_SERVICE_KEY=... npm run test:db
```
The e2e tests create their own `e2e-*` events and staff logins (`e2e-<role>@example.test`).
Never point them at the live project.

## Status
- [x] Phase 1: Foundation (brand, layout, schema + RLS, admin auth and roles, installable app)
- [x] Phase 2: Events & info (public pages, sample-data fallback)
- [x] Phase 3: Registration (form, waitlist, parent consent, booking page, EFT + proof of
      payment, admin registrations, payments, health access log, CSV exports, emails)
- [x] Phase 4: Live camp (programme builder, live programme with Now/Next, offline,
      QR check-in, "Happening now", daily cron: reminders, waitlist, POPIA retention)
- [x] Phase 5: Extras (live Q&A and polls with projector screen, prayer requests,
      testimonies, feedback, photo gallery, group email, programme filters and
      "My schedule", speaker past messages)

Not built (need a decision, money, or content): online card payments (Yoco), push
notifications, discount codes, group registration, Afrikaans/other language toggle,
verse of the day. See `TODO-CONTENT.md`.

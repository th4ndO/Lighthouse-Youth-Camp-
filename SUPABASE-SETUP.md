# Connecting the real database (Supabase)

Hand-over for setting up the live database. Until this is done the site runs on
clearly marked SAMPLE data, which is safe but not real.

## Where things are

| What | Value |
|---|---|
| Supabase organisation | **LCCYouthCampIn** (Free plan) |
| Supabase project ref | `kzzfiipvedcsccyrtbba` |
| Vercel team | `team_7iL1yrOnIknhqSYPcwGQNhg3` |
| Vercel project | `lighthouseyouthcamp` (`prj_jF9VHyZ4bgOfKEkNS1aGWDzSnOlF`) |
| GitHub repo / branch | `th4ndO/Lighthouse-Youth-Camp-`, branch `phase-5-extras` (all 5 phases) |
| Schema | `supabase/migrations/` (6 files, apply in name order) |
| Sample data | `supabase/seed.sql`: **do not** load into the live project |

## Part 1: for you (the owner), about 2 minutes

Claude's Supabase connection can reach one organisation at a time. Point it at the camp:

1. Go to **claude.ai/customize/connectors** and open **Supabase**.
2. **Disconnect**, then **Connect** again.
3. Sign in with the Supabase login that owns **LCCYouthCampIn**, and pick that
   organisation when Supabase asks which one to allow.
4. Start a **new** Claude session (connections are only picked up when a session
   starts), attach this repo, and say: *"Follow SUPABASE-SETUP.md"*.

While connected to LCCYouthCampIn, Claude can't reach your Profound Productions
projects. Reconnect and pick that organisation when you need it again.

## Part 2: for Claude, in the new session

Stop and tell the owner if any step fails. Don't guess or work around it.

1. **Check access.** `get_project` on `kzzfiipvedcsccyrtbba` must return
   `ACTIVE_HEALTHY`. If it says "no permission", Part 1 wasn't done with the right
   organisation. Say so and stop.
2. **Check it's empty.** `list_tables` (public schema). If tables already exist
   (for example, the owner ran the SQL file by hand), compare them with the
   migrations instead of re-applying, and report what you found.
3. **Apply the schema.** Use `apply_migration` once per file in
   `supabase/migrations/`, in name order, with the file name (without the date and
   `.sql`) as the migration name. Don't load `seed.sql`.
4. **Verify.**
   - There should be 24 tables in `public`, all with row-level security on:
     `select count(*) from pg_tables where schemaname='public' and not rowsecurity;` must be 0.
   - Buckets `proof-of-payment` (private) and `media` must exist in `storage.buckets`.
   - Run `get_advisors` (security, then performance). Fix anything the migrations
     caused (as a new migration added to the repo too), and report the rest.
5. **Keys for Vercel.** `get_project_url` and `get_publishable_keys` give the URL
   and anon key. The **service-role key must not pass through chat**. Ask the owner
   to copy it from Supabase (Project Settings → API) straight into Vercel.
6. **Vercel environment variables** (Production and Preview), on project
   `lighthouseyouthcamp`:
   - `NEXT_PUBLIC_SUPABASE_URL`: project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: anon (or publishable) key
   - `SUPABASE_SERVICE_ROLE_KEY`: the owner adds this one themselves
   - `CRON_SECRET`: a long random string (`openssl rand -hex 32`)
   - `NEXT_PUBLIC_SITE_URL`: the site's URL

   Earlier, the Vercel connection was refused (403) for project changes. If
   `create_project_env` is refused too, give the owner the list to add under
   Settings → Environment Variables.
7. **Auth settings.** Admin sign-in is email and password (`signInWithPassword`); there
   are no magic links. Ask the owner to set the Site URL under Supabase Authentication
   → URL Configuration, and to turn off public sign-ups (Authentication → Sign In / Providers),
   because staff accounts are added by hand.
8. **First admin.** The owner adds themselves under Authentication → Users (auto-confirm),
   then run: `update public.profiles set role = 'admin', name = '<name>' where email = '<email>';`
   Ask for the email. Don't guess it.
9. **Redeploy.** Use `create_deployment` with team `team_7iL1yrOnIknhqSYPcwGQNhg3`,
   project `prj_jF9VHyZ4bgOfKEkNS1aGWDzSnOlF`, gitSource github
   `th4ndO/Lighthouse-Youth-Camp-` ref `phase-5-extras`, and projectSettings
   `{framework: "nextjs", nodeVersion: "22.x"}`. Wait for READY.
10. **Check it live.** Get a share link with `get_access_to_vercel_url`. Then check:
    - the "SAMPLE data" banner is gone;
    - pages load with no errors;
    - `/admin` sign-in works;
    - the home page shows "Dates for the next camp are coming soon" (the database
      starts with no events).
11. **Update the docs.** Tick this off in `TODO-CONTENT.md`, and note in
    `ADMIN-GUIDE.md` that the live database is connected. Commit to
    `phase-5-extras` and push.

## What stays off until the owner says yes

These are deliberately not switched on, because the brief says to ask first:

- **Sending real emails.** Needs a Resend account and a sender domain. Until then,
  emails are only logged in Admin → Emails.
- **Bot check on the registration form.** Cloudflare Turnstile keys; free, but
  it's another account.
- **Paid plans of any kind.**

## Privacy reminders (POPIA)

- Health info is admin-only, and every view is logged. It's deleted 30 days after
  each event by the daily job, which needs `CRON_SECRET`.
- Prayer requests are deleted after 90 days.
- Have the church approve the privacy policy wording (`/privacy` is still marked
  DRAFT) before real registrations open.

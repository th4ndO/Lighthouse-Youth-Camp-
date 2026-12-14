# Supabase

- `migrations/` holds the schema. Apply in order (Supabase CLI `supabase db push`,
  or paste into the SQL editor for a fresh project).
- `seed.sql` is **sample data**, clearly marked. Use it in dev/preview only.

## Roles
`profiles.role` is `admin`, `editor`, `checkin` or empty (no access). New logins
get an empty role; an admin grants one at `/admin/users`. Nobody can change
their own role (database trigger).

| | Public | Check-in | Editor | Admin |
|---|---|---|---|---|
| Published events, sessions, speakers, posts, active announcements | read | read | write* | write |
| Registrations | - | name + ticket via `checkin_lookup()` / `checkin_mark()` | - | full |
| Guardian consents | - | - | - | full |
| Health info | - | - | - | via `admin_get_health()`, every call logged |

\* Editors can write sessions/days, speakers, posts and announcements, not events.

## First admin
1. Authentication → Users → Add user (email + password, auto-confirm).
2. SQL editor: `update public.profiles set role = 'admin', name = '[NAME]' where email = '[EMAIL]';`

## Still to add (later phases)
- Retention jobs (health info deleted 30 days after the event; registrations
  anonymised after `[2 YEARS]`): pg_cron or Vercel Cron in Phase 3.
- Phase 5 tables: questions, prayer_requests, polls.

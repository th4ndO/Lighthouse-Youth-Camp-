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

## Phase 5 tables
| Table | Public | Editor | Admin |
|---|---|---|---|
| `questions` | sees approved only; submits via server action | moderates | moderates |
| `polls` / `poll_votes` | sees open/closed polls; votes via server action; counts via `poll_results()` | manages | manages |
| `prayer_requests` | submits; sees the wall via `prayer_wall()` (approved + shared only) | - | full |
| `testimonies` | sees approved; submits | moderates | moderates |
| `feedback` | submits (anonymous) | - | read, delete |
| `albums` / `photos` | published only | full | full |
| `email_broadcasts` | - | - | read (written by the server) |

`media_optouts(event)` returns only names (and a reason) of under-18s without photo
consent, for editors. Public submissions go through rate-limited server actions using
the service role; the public has no direct write access to any table.

## Retention
The daily cron (`/api/cron/daily`, 07:00 SAST) calls `run_retention()` (health info 30 days
after an event, registrations anonymised after `[2 YEARS]`) and `run_prayer_retention()`
(prayer requests after 90 days).

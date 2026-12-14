# Lighthouse Youth Camp: rules for working on this repo

Website + PWA for Lighthouse Youth Camp (youth ministry of Lighthouse Christian
Centre, Pretoria). Next.js 15 App Router, React 19, TypeScript, Tailwind 3,
Supabase, Vercel. Full brief: `docs/BRIEF.md`.

## Git & deploy
- `main` is production once Vercel is connected. Never commit to `main` directly.
- Work on a branch (`phase-N-...` or `change/<short-description>`), push it, share
  the Vercel preview URL, and let Benji merge after testing on his phone.
- Run `npm run build` before pushing. Don't push a failing build.

## Content
- Never invent real-looking facts (dates, prices, names, numbers, bank details).
  Use `[PLACEHOLDERS]` and list them in `TODO-CONTENT.md`.
- Sample data must say "SAMPLE" (see `supabase/seed.sql`).
- South African English (colour, centre, programme). Dates "Fri 10 Jan", times in SAST.

## Brand (brand-kit/03 Brand Guide)
- Logos live in `public/brand/` exactly as supplied. Never recolour, redraw or
  rebuild them in CSS. Use `<Logo>`; it enforces minimum sizes (emblem 150px,
  horizontal 300px, icon 32px). Keep clear space of 1/6 of the logo width.
- Year goes in `<YearTag>` beside/under the logo, never inside it.
- Measured contrast: small text and links must be teal. Coral-deep on cream is
  3.87:1, so large text only (buttons are 18px bold). Plain coral and mustard are
  never text on cream.

## Data & privacy (POPIA, most users are minors)
- RLS on every table. Tests for policies: see `supabase/README.md`.
- Health info only via `admin_get_health()` (logged). Editors never see personal
  data; check-in volunteers use `checkin_lookup()` / `checkin_mark()` only.
- Service role key: server only (`lib/supabase/admin.ts`), after Zod validation.
- Ask before adding paid services, new kinds of personal data, or anything that
  messages real people.
- When an admin page or workflow changes, update `ADMIN-GUIDE.md`.

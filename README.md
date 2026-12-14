# Lighthouse Youth Camp

Website and installable web app for Lighthouse Youth Camp (Lighthouse Christian
Centre, Pretoria). Spec: [`docs/BRIEF.md`](docs/BRIEF.md). Missing content:
[`TODO-CONTENT.md`](TODO-CONTENT.md). Leader how-tos: [`ADMIN-GUIDE.md`](ADMIN-GUIDE.md).

## Run locally
```bash
npm install
cp .env.example .env.local   # optional: without Supabase keys the site shows SAMPLE data
npm test                     # unit tests (event status, capacity, age/consent, dates)
npm run dev
```

## Connect Supabase
1. Create a Supabase project (region: closest to South Africa).
2. Apply `supabase/migrations/*.sql` in order (SQL editor or `supabase db push`).
3. Optional for previews: run `supabase/seed.sql` (sample data, clearly marked).
4. Put the URL, anon key and service role key in `.env.local` and in Vercel.
5. Create the first admin: see `supabase/README.md`.

## Deploy
Import the repo into Vercel (framework: Next.js) and add the env vars from
`.env.example`. Every pushed branch gets a preview URL; `main` is production.

## Status
- [x] Phase 1: Foundation (brand tokens, fonts, logos, layout, schema + RLS, admin auth & roles, installable manifest)
- [x] Phase 2: Events & info (public pages; admin editors for events/news/speakers come once Supabase is connected)
- [ ] Phase 3: Registration
- [ ] Phase 4: Live camp (programme, offline, check-in)
- [ ] Phase 5: Extras

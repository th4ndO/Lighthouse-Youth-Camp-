# Lighthouse Youth Camp — Website

> **Brief for Claude Code.** Build a mobile-first website and installable web app for **Lighthouse Youth Camp**, the youth ministry of **Lighthouse Christian Centre** (Pretoria, South Africa). Young people use it to find out when the next camp or conference is, register, follow the daily programme while they are at camp, and keep up with news. Youth leaders use it to run all of that without touching code.
>
> Read this whole file before writing code. Work in the phases in §12. Where a fact is missing (dates, prices, venue, people), **use a clearly marked placeholder like `[VENUE]` — never invent real-looking details.**

---

## 1. Brand kit (use it exactly)

The brand kit is in `/brand-kit/` (logo SVG/PDF/PNG, colours, fonts, Brand Guide, User Manual). Logo SVG and PNG files are copied to `/public/brand/`. Read the Brand Guide PDF before designing anything.

### Brand quick reference

| Token | Value | Use |
|---|---|---|
| Deep Teal | `#264653` | Primary: text, headers, dark sections, logo lines |
| Coral | `#E07A5F` | Accent: buttons, big headings, highlights |
| Deep Coral | `#C8553D` | Coral for small text and button backgrounds that need contrast |
| Mustard | `#E9C46A` | Light and warmth: lines, icons, small highlights (never text on cream) |
| Sage | `#84B59F` | Soft support: cards, illustrations |
| Cream | `#F6F1E7` | Page background (instead of white) |

- **Fonts (Google Fonts, free, OFL):** **Anton** for headings (always in CAPITALS), **Archivo** for everything else (400 for body, 600 for labels and buttons). Load them with `next/font/google`.
- **Logo versions:** full-colour emblem (default), white emblem (on teal or dark photos), horizontal lockup (site header on desktop), icon (favicon, app icon, small spaces).
- **Taglines:** "Faith • Fun • Fellowship". Each year's camp uses a **"CAMP 2027"-style year tag** beside the logo, never inside it (Brand Guide p.08).
- **Feel:** warm, youthful, calm, not loud or neon. Generous spacing, rounded cards, simple line icons (Lucide), and real photos of the youth (with consent, see §9).
- **Voice:** friendly and short, the way a youth leader talks. Faith-centred but not preachy. South African English (colour, centre, programme).
- **Accessibility:** all text must meet WCAG AA contrast. Mustard and Coral on Cream fail for small text, so use Deep Teal or Deep Coral there.
  - *Build note (measured):* Deep Coral on Cream is 3.87:1, which passes AA for **large** text only. Small text therefore uses Deep Teal; buttons use 18px bold labels.

---

## 2. Who uses it

| Role | Who | What they need |
|---|---|---|
| **Visitor** | Anyone, including parents and friends who've been invited | See what the camp is, the next event, and how to register |
| **Camper** | Registered youth (roughly 12–25, `[CONFIRM AGE RANGE]`) | Register, see their booking and QR ticket, follow the live programme, get news, ask questions in sessions |
| **Parent / guardian** | Parents of under-18s | Give consent, see costs, packing list, safety info and contact details |
| **Admin** | Youth pastor, core leaders | Everything: events, registrations, payments, programme, news, users |
| **Editor** | Media or comms volunteers | News, gallery, programme changes (no access to personal data) |
| **Check-in volunteer** | At the camp gate | Scan QR codes and mark people as arrived (sees name and ticket only) |

---

## 3. Feature list

Legend: **[MVP]** = phase 1 (must have) · **[P2]** = phase 2 · **[P3]** = nice to have later

### 3.1 Home `/`
- **[MVP]** Hero with the logo, the current year tag and a **countdown to the next event**, plus a big "Register" button (or "Registration opens [date]" / "Full: join the waitlist").
- **[MVP]** **"Happening now" mode:** during a live camp, the home page switches to show the **Now / Next** session (title, speaker, venue, time) and a link to the full day's programme.
- **[MVP]** Latest 3 news posts, the upcoming events list, and quick links (What to bring, FAQs, Contact).
- **[P2]** Latest podcast episode (Spotify embed), photo highlights, verse of the day.

### 3.2 Events: camps and conferences `/events`, `/events/[slug]`
Each event has a type (Camp, Conference, Day event, Weekend retreat).
- **[MVP]** Event page: name, theme, year tag, dates, venue (map link), age range, cost and what's included, a "What to bring" checklist, speakers, a programme overview, FAQs, registration status and **capacity** (spots left), and an "Add to calendar" button (.ics).
- **[MVP]** Registration states: *Coming soon → Open → Closing soon → Full (waitlist) → Closed → Live → Past*.
- **[MVP]** Past events are archived with their theme, year tag and a gallery link.

### 3.3 Registration `/events/[slug]/register`
- **[MVP]** A multi-step mobile form:
  1. **Camper details:** name, surname, date of birth, gender, cell, email, home church (default LCC, or "visitor"), cell group, T-shirt size.
  2. **Emergency contact:** name, relationship, number.
  3. **Health:** allergies, dietary needs, medical conditions or medication, and anything leaders should know (optional, see §9).
  4. **Parent / guardian consent:** shown **only if under 18 on the event start date**. It needs the guardian's name, number and email, and ticked consent for: attending, emergency medical treatment, photos/video, and the code of conduct. The guardian gets an email to confirm.
  5. **Payment:** see §3.4.
  6. **Review & submit.**
- **[MVP]** Afterwards, a confirmation screen and email with a **booking reference and QR code**, a "Share on WhatsApp" button, and an "Add to calendar" button.
- **[MVP]** **Magic link** (no password) to view or edit the booking, upload proof of payment, or cancel.
- **[MVP]** Capacity limits, an automatic **waitlist**, and a registration close date.
- **[P2]** Group registration: a leader registers several campers at once. Also optional camper accounts, so details are remembered next year.
- **[P2]** Discount or bursary codes, and early-bird pricing.

### 3.4 Payments
- **[MVP]** **EFT with proof-of-payment upload.** Show the bank details `[CHURCH BANK DETAILS]` with the booking reference as the payment reference, and let admins mark each booking Unpaid / Deposit / Paid / Waived.
- **[P2]** Card payments through **Yoco** (already used on another project: cocobliss.co.za). Webhook-verified, with no card data touching our server.
- Deposit + balance support, and a "Pay later / at the gate" option set per event.

### 3.5 Live programme ("Today at camp") `/events/[slug]/programme`
The heart of the camp experience: the youth check this many times a day.
- **[MVP]** Day tabs (Fri / Sat / Sun…) with a timeline of sessions. Each session has a time, title, type (Worship, Word / Sermon, Workshop, Games, Meal, Free time, Prayer), speaker, venue on the campsite, and a short description.
- **[MVP]** A **"Now" marker** and an auto-scroll to the current session, plus a **"Next up"** banner.
- **[MVP]** Changes made by admins show up for everyone within seconds (Supabase Realtime). Changed or moved sessions are marked "Updated".
- **[MVP]** **Works offline** after one visit (PWA cache), because campsite signal is often poor.
- **[P2]** Filter by type or by workshop track, and "My schedule" (star sessions).
- **[P2]** Each sermon page shows the speaker, scripture reference, notes/outline, and later the recording or podcast episode.

### 3.6 Speakers `/speakers`, `/speakers/[slug]`
- **[MVP]** Photo, name, title or role, short bio, home church, and the sessions they're leading at upcoming events.
- **[P2]** Past messages (links to podcast episodes or recordings).

### 3.7 News & announcements `/news`, `/news/[slug]`
- **[MVP]** Posts with a cover image, title, date, short body, and categories (Announcement, Camp update, Testimony, Recap). Pinned posts go first.
- **[MVP]** An **announcement bar** at the top of the site for urgent notices ("Buses leave at 15:00 from the church!").
- **[P2]** **Web push notifications** (opt-in) for urgent announcements and "session starting in 10 min". Also a link to the WhatsApp channel `[WHATSAPP CHANNEL LINK]`.

### 3.8 Interaction (phase 2)
- **[P2] Ask the speaker:** during a session, campers send questions (anonymous by default). Leaders see them live and approve them before anything is displayed.
- **[P2] Live polls** and quizzes during sessions, with results on the projector screen (`/live/[session]/screen`).
- **[P2] Prayer requests:** private by default, seen by the prayer team only. A "share publicly" option is moderated.
- **[P2] Testimonies:** submit a story after camp, which an editor approves before it's published.
- **[P2] Post-camp feedback survey**, emailed automatically the day after the event.
- **[P3]** A daily devotional or verse of the day, camp team/house points scoreboard, and a photo upload wall (moderated).

### 3.9 Media `/gallery`, `/podcast`
- **[P2]** Photo galleries per event, from photos with consent only (§9). Albums are uploaded by editors.
- **[MVP]** **Podcast page** that embeds the Spotify show: https://open.spotify.com/show/0HJV8ysHP2KNKrxhtVDqF8 (the show is called "L C C Youth Camp").
- **[P3]** A YouTube embed for recorded sermons.

### 3.10 Info pages
- **[MVP]** About (who we are, vision, the meaning of the logo: see Brand Guide p.02), What to expect, What to bring (a checklist that can be ticked off and printed), Code of conduct, FAQs, Contact (form plus `[PHONE]`, `[EMAIL]`, the church address on a map), and Privacy policy.
- **[MVP]** A "For parents" page covering safety, supervision, medical and contact, plus costs.

### 3.11 Admin dashboard `/admin`
Simple enough for a youth leader on a phone.
- **[MVP]** Events: create, edit, duplicate last year's event, and set capacity, prices and registration dates.
- **[MVP]** Programme builder: add, edit or move sessions by drag and drop. Changes go live instantly.
- **[MVP]** Registrations table: search, filter (paid / unpaid, age, gender, consent missing), view proof of payment, mark as paid, move people off the waitlist, and **export to CSV/Excel** (for rooming lists, kitchen counts and T-shirt orders).
- **[MVP]** Dashboard numbers: registered, paid, waitlisted, under-18s missing consent, T-shirt size totals, dietary needs totals.
- **[MVP]** News and announcement bar editor, and the speakers editor.
- **[MVP]** **Check-in mode:** scan the QR code with the phone camera, then the booking shows ✓ Arrived. Search by name works as a backup.
- **[P2]** Email everyone registered for an event (through Resend), plus an audit log.
- Every admin action respects roles (§2). Editors never see health or contact data.

### 3.12 Platform features
- **[MVP]** **PWA:** installable on the home screen (icon from the brand kit, name "LYC Camp"), with an offline programme and offline event info.
- **[MVP]** Mobile-first, fast on cheap Android phones and slow data: small images (next/image, WebP/AVIF), no heavy libraries, and a home page under ~200 KB of JS.
- **[MVP]** SEO and sharing: Open Graph images per event (logo + event name + dates) so WhatsApp link previews look good.
- **[MVP]** Analytics: Vercel Analytics (no cookies banner needed).
- **[P2]** Afrikaans, Tshivenda or other language toggle `[CONFIRM IF NEEDED]`.

---

## 4. Tech stack

- **Next.js 15 (App Router) + React 19 + TypeScript**
- **Tailwind CSS**, with brand tokens from §1 in `tailwind.config` and **shadcn/ui** components restyled to the brand
- **Supabase:** Postgres, Auth (email magic links for campers, email+password for admins), Storage (proof of payment, photos), **Realtime** (live programme and Q&A), and **Row Level Security on every table**
- **Resend** for emails (confirmation, guardian consent, reminders), with React Email templates in brand colours
- **Vercel** hosting, Vercel Cron (reminders, feedback emails), and Vercel Analytics
- **Yoco** (phase 2) for card payments
- `qrcode` for tickets, and `@zxing/browser` or similar for scanning QR codes at check-in
- `serwist` (or `next-pwa`) for the service worker and offline caching
- Zod for validating every form and API input

---

## 5. Data model (Supabase)

Implemented in `supabase/migrations/`. Original starting point:

- `events`: slug, name, type, theme, year_tag, starts_at, ends_at, venue_name, venue_address, map_url, age_min, age_max, capacity, price_cents, deposit_cents, reg_opens_at, reg_closes_at, status, cover_image, what_to_bring (jsonb), faqs (jsonb), published
- `event_days`: event_id, date, label ("Day 1 · Friday")
- `sessions`: event_id, day_id, starts_at, ends_at, title, type, speaker_id, venue, description, scripture, notes_md, media_url, is_updated
- `speakers`: slug, name, title, church, bio, photo
- `registrations`: event_id, reference (e.g. `LYC27-0042`), status (pending / confirmed / waitlist / cancelled), first_name, last_name, dob, gender, phone, email, home_church, cell_group, tshirt_size, emergency_name, emergency_relation, emergency_phone, payment_status, amount_paid_cents, pop_file, checked_in_at, magic_token_hash
- `registration_health` (**separate table, stricter RLS: admins only**): registration_id, allergies, dietary, medical, medication, notes
- `guardian_consents`: registration_id, guardian_name, guardian_phone, guardian_email, consent_attend, consent_medical, consent_media, consent_conduct, confirmed_at, ip
- `posts`: slug, title, body_md, cover_image, category, pinned, published_at
- `announcements`: message, link, level (info / urgent), active_from, active_to
- `questions` (P2): session_id, body, is_anonymous, status (new / approved / answered / hidden)
- `prayer_requests` (P2): body, name (optional), is_public, status
- `polls`, `poll_options`, `poll_votes` (P2)
- `profiles`: user_id, role (admin / editor / checkin), name

---

## 6. Pages / routes

```
/                         Home (switches to "Happening now" during a live camp)
/events                   Upcoming + past events
/events/[slug]            Event details
/events/[slug]/register   Registration form
/events/[slug]/programme  Live daily programme (offline-capable)
/booking/[token]          Camper's booking: QR ticket, pay, edit, cancel
/consent/[token]          Guardian confirms consent
/speakers, /speakers/[slug]
/news, /news/[slug]
/podcast
/gallery, /gallery/[album]            (P2)
/about, /parents, /what-to-bring, /code-of-conduct, /faq, /contact, /privacy
/live/[session]           Ask a question / vote (P2)
/live/[session]/screen    Projector view (P2)
/admin/...                Dashboard, events, programme, registrations, check-in, news, speakers, users
```

---

## 7. Design direction

- Cream background, deep teal text, coral buttons, and mustard as a thin accent line (like the rule under the logo in the horizontal lockup).
- Anton headings in capitals, big and confident. Archivo body.
- **Event cards** carry the year-tag pill (coral or teal, alternating by year).
- **Programme timeline**: a vertical line in teal, session cards with a coloured left dot per type (Worship = mustard, Word = coral, Workshop = sage, Games = teal, Meal = cream with outline). Avoid thick coloured left borders. The "Now" card gets a soft glow and a "NOW" label.
- **Header:** horizontal logo on desktop, icon + "LYC" on mobile. Bottom tab bar on mobile: Home · Programme · Events · News · More.
- Use the **white emblem** on teal sections and the **full-colour emblem** on cream. Respect clear space and minimum sizes (Brand Guide p.04).
- Photos: real youth photos (with consent) or placeholders. **No stock photos of other people pretending to be our youth.**

---

## 8. Emails (Resend + React Email, brand styled)

1. Registration received (with reference, amount and payment instructions)
2. Guardian consent request (for under-18s), then guardian confirmed
3. Payment confirmed, with QR ticket attached
4. Waitlist → spot available (24h to confirm)
5. Reminder 7 days and 1 day before (packing list, departure time and place)
6. Programme or major change announcement (admin-triggered)
7. Post-camp thank you, feedback survey, testimonies and photos link

Every email: logo at the top, teal header, coral button, and a footer with the church contact details and "Lighthouse Christian Centre".

---

## 9. Safety, privacy and the law (do not skip)

Most users are **minors** and the site holds **health information**, so it falls under South Africa's **POPIA** (Protection of Personal Information Act). Build these in from day one:

- **Guardian consent** for under-18s, with a record of who consented and when (`guardian_consents`).
- **Collect only what's needed.** Health info is optional and is stored in a separate table that **only admins** can read (RLS), with an access log.
- **Never** publicly list who is registered, show campers' names or photos without media consent, or expose contact details to editors or check-in volunteers.
- **Photos:** only publish people whose registration has `consent_media = true`. Admin tools should flag this.
- **Q&A and prayer requests are moderated** before anything is shown publicly, with a profanity filter and rate limiting.
- **Privacy policy page** `[CHURCH TO APPROVE WORDING]`: who the responsible party is (the church), why data is collected, how long it's kept, and how to ask for deletion.
- **Retention:** health info is deleted automatically 30 days after the event ends. Registrations are anonymised after `[2 YEARS]`.
- Supabase RLS on **every** table, service-role key only on the server, rate limiting on forms, Turnstile or hCaptcha on public forms, and file upload limits (PDF/JPG/PNG, 5 MB) for proof of payment.

> Note for Benji: a lawyer or the church's information officer should approve the privacy policy and consent wording before launch. The code only provides the mechanism.

---

## 10. Content Benji or the church must supply

Tracked in `TODO-CONTENT.md`.

---

## 11. Quality bar

- Lighthouse scores ≥ 90 on mobile for Performance, Accessibility, Best Practices and SEO.
- Works on a small Android phone (360 px wide) and on a slow 3G connection.
- Each form is usable one-handed, with big touch targets (≥ 44 px), helpful errors, and progress that survives a refresh.
- Times are shown in **Africa/Johannesburg (SAST)**, and dates are written as "Fri 10 Jan".
- Tests: Playwright end-to-end for register → pay → consent → check-in, and unit tests for capacity/waitlist and age/consent logic.
- Seed script with **sample data clearly marked as sample** (e.g. "SAMPLE: Winter Camp 2027").

---

## 12. Build phases

1. **Foundation:** Next.js, Tailwind brand tokens, fonts, logo files, layout (header, bottom tabs, footer), Supabase project and schema with RLS, admin auth and roles, deploy to Vercel.
2. **Events & info:** event list and detail pages, info pages, home page with countdown, speakers, news and the announcement bar, podcast page.
3. **Registration:** multi-step form, guardian consent flow, EFT and proof of payment, emails, booking page with QR, capacity and waitlist, admin registrations table with exports.
4. **Live camp:** programme builder, live programme with realtime updates and Now/Next, offline PWA, check-in scanner, "Happening now" home mode.
5. **Phase 2:** Yoco payments, push notifications, ask-the-speaker, polls, prayer requests, testimonies, galleries, feedback survey, group registration.

At the end of each phase: deploy a preview, give Benji a short checklist to test on his phone, and wait for his OK before the next phase.

---

## 13. Rules for Claude Code

- Never invent real-looking facts (dates, prices, names, phone numbers, bank details). Use `[PLACEHOLDERS]` and list them in `TODO-CONTENT.md`.
- Never alter the logo files. Use them as supplied. Don't recreate the logo in CSS or redraw it.
- Ask before adding paid services, collecting new kinds of personal data, or anything that sends messages to real people.
- Keep secrets in environment variables (`.env.local`, Vercel env). Commit a `.env.example`.
- Write a short `ADMIN-GUIDE.md` for youth leaders (how to add an event, update the programme, mark payments, check people in), in plain language with screenshots once built.

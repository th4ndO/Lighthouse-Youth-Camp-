# Content still needed

The site shows these as `[PLACEHOLDERS]` until the church supplies them. Don't
replace them with guesses.

| Placeholder | Where it's used | Status |
|---|---|---|
| `[DOMAIN]` | Site URL, email sender | Needed |
| `[PHONE]`, `[EMAIL]`, `[CHURCH ADDRESS]` | Footer, Contact page, emails (`lib/site.ts`) | Needed |
| `[WHATSAPP CHANNEL LINK]` | News, Contact | Needed |
| `[CHURCH BANK DETAILS]` | EFT payment step and emails (Phase 3) | Needed |
| `[CONFIRM AGE RANGE]` | Event age range (brief says roughly 12-25) | Confirm |
| Next camp: dates, `[VENUE]`, address, cost, deposit, capacity, theme | Event page | Needed |
| Speakers: names, photos, bios | Speakers pages | Needed |
| Leaders: main pastor and youth leaders' names, roles, photos (with consent), short bios | About page, "Our leaders": add in Admin → Leaders | Needed |
| Programme for the next camp | Live programme | Needed |
| Code of conduct, "What to bring" list | Info pages | Needed |
| `[ABOUT TEXT]`, `[VISION STATEMENT]` | About page | Needed |
| `[A TYPICAL DAY AT CAMP]`, `[SLEEPING ARRANGEMENTS]` | What to expect | Needed |
| `[SUPERVISION]`, `[FIRST AID]`, `[EMERGENCY NUMBER DURING CAMP]`, `[BURSARIES]` | For parents | Needed |
| `[ANSWER: are visitors from other churches welcome?]` | FAQs | Needed |
| `[WHAT'S INCLUDED]` (per event) | Event page cost box | Needed |
| `[NAME, EMAIL]` of the information officer, data region wording | Privacy policy | Needed |
| Photos from past camps (with media consent) | Gallery: upload in Admin → Gallery | Needed |
| Names and emails of the first admins | Admin access | Needed |
| `[CHURCH TO APPROVE WORDING]` | Privacy policy and consent wording: needs sign-off from the church's information officer or a lawyer (POPIA) | Needed before launch |
| `[2 YEARS]` | How long before old registrations are anonymised | Confirm |
| Language toggle? `[CONFIRM IF NEEDED]` | Not built | Confirm |
| `[CONFIRM DATA REGION AND CROSS-BORDER TRANSFER WORDING]` | Privacy policy | Needed |
| Sender address for emails (`EMAIL_FROM`) and a Resend account | Emails are only logged until then | Decide |

## Decisions needed (not built yet)
- **Online card payments (Yoco)**: has fees per transaction. EFT works today.
- **Push notifications**: free, but asks campers' phones for permission; announcements and
  the live programme cover most of it today.
- **Discount codes, group/family registration**: say if you want these.
- **Verse of the day**: needs a list of verses chosen by the church.

## How placeholders show on the site
Unfilled placeholders are highlighted in mustard on the page, so nobody
mistakes them for real content.

- [x] **Live database connected** (14 Dec 2026). The site now reads the real
  Supabase project, so the SAMPLE data is gone and pages stay empty until you add
  content in `/admin`. (Without the Supabase settings, e.g. on a local copy, the
  SAMPLE data from `lib/data/sample.ts` still shows, with a banner.)

/**
 * SAMPLE DATA, shown only while Supabase isn't connected, so the site can be
 * previewed. Every name says "SAMPLE" and every unknown fact is a
 * [PLACEHOLDER]. Dates are generated relative to "now" so the preview always
 * shows an upcoming event and a past one. Keep in step with supabase/seed.sql.
 */
import type { Announcement, CampEvent, CampSession, Leader, Post, Speaker } from "./types";

const DAY = 86_400_000;

/** Midnight SAST (UTC+2, no DST) `days` from now, plus `hour` hours. */
function sast(days: number, hour: number) {
  const now = new Date();
  const base = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - 2 * 3_600_000;
  return new Date(base + days * DAY + hour * 3_600_000).toISOString();
}

/** First Friday at least `minDays` away. */
function nextFriday(minDays: number) {
  const d = new Date(Date.now() + minDays * DAY);
  const add = (5 - d.getUTCDay() + 7) % 7;
  return minDays + add;
}

const campStart = nextFriday(75);
const campYear = new Date(sast(campStart, 16)).getUTCFullYear();
const pastStart = -60 - ((new Date(Date.now() - 60 * DAY).getUTCDay() + 2) % 7);
const pastYear = new Date(sast(pastStart, 16)).getUTCFullYear();

export const sampleSpeakers: Speaker[] = [
  { id: "spk-1", slug: "sample-speaker-one", name: "SAMPLE: Speaker One", title: "[TITLE]", church: "[CHURCH]", bio: "Sample bio. Replace with a real speaker's short bio once the church sends it.", photo: null },
  { id: "spk-2", slug: "sample-speaker-two", name: "SAMPLE: Speaker Two", title: "[TITLE]", church: "[CHURCH]", bio: "Sample bio. Replace with a real speaker's short bio once the church sends it.", photo: null },
];

export const sampleLeaders: Leader[] = [
  { id: "ldr-1", name: "SAMPLE: Lead Pastor", role: "[ROLE, e.g. Senior Pastor]", bio: "Sample bio. Replace with the pastor's own short bio once the church sends it.", photo: null, is_lead: true, sort_order: 0 },
  { id: "ldr-2", name: "SAMPLE: Youth Leader One", role: "[ROLE]", bio: null, photo: null, is_lead: false, sort_order: 1 },
  { id: "ldr-3", name: "SAMPLE: Youth Leader Two", role: "[ROLE]", bio: null, photo: null, is_lead: false, sort_order: 2 },
  { id: "ldr-4", name: "SAMPLE: Youth Leader Three", role: "[ROLE]", bio: null, photo: null, is_lead: false, sort_order: 3 },
];

export const sampleEvents: CampEvent[] = [
  {
    id: "evt-upcoming",
    slug: "sample-camp",
    name: `SAMPLE: Camp ${campYear}`,
    type: "camp",
    theme: "[SAMPLE THEME]",
    year_tag: `CAMP ${campYear}`,
    starts_at: sast(campStart, 16),
    ends_at: sast(campStart + 2, 14),
    venue_name: "[VENUE]",
    venue_address: "[VENUE ADDRESS]",
    map_url: null,
    age_min: 12,
    age_max: 25,
    capacity: 120,
    price_cents: 0,
    deposit_cents: null,
    allow_pay_at_gate: false,
    included: "[WHAT'S INCLUDED]",
    departure_info: "[DEPARTURE TIME AND PLACE]",
    reg_opens_at: sast(-10, 8),
    reg_closes_at: sast(campStart - 10, 22),
    status_override: null,
    cover_image: null,
    what_to_bring: ["Sleeping bag and pillow", "Bible, notebook and pen", "Warm clothes", "Toiletries and towel", "[ADD ITEMS]"],
    faqs: [
      { q: "SAMPLE: Can friends from other churches come?", a: "SAMPLE answer. Replace with the real answer." },
      { q: "SAMPLE: Is transport included?", a: "SAMPLE answer. Replace with the real answer." },
    ],
    published: true,
  },
  {
    id: "evt-conf",
    slug: "sample-youth-conference",
    name: `SAMPLE: Youth Conference ${campYear}`,
    type: "conference",
    theme: "[SAMPLE THEME]",
    year_tag: `CONFERENCE ${campYear}`,
    starts_at: sast(campStart + 63, 9),
    ends_at: sast(campStart + 63, 17),
    venue_name: "[VENUE]",
    venue_address: null,
    map_url: null,
    age_min: 13,
    age_max: 25,
    capacity: null,
    price_cents: 0,
    deposit_cents: null,
    allow_pay_at_gate: true,
    included: null,
    departure_info: null,
    reg_opens_at: sast(campStart + 7, 8),
    reg_closes_at: null,
    status_override: null,
    cover_image: null,
    what_to_bring: [],
    faqs: [],
    published: true,
  },
  {
    id: "evt-past",
    slug: "sample-past-camp",
    name: `SAMPLE: Camp ${pastYear} (past)`,
    type: "camp",
    theme: "[PAST THEME]",
    year_tag: `CAMP ${pastYear}`,
    starts_at: sast(pastStart, 16),
    ends_at: sast(pastStart + 2, 14),
    venue_name: "[VENUE]",
    venue_address: null,
    map_url: null,
    age_min: 12,
    age_max: 25,
    capacity: 100,
    price_cents: 0,
    deposit_cents: null,
    allow_pay_at_gate: false,
    included: "[WHAT'S INCLUDED]",
    departure_info: "[DEPARTURE TIME AND PLACE]",
    reg_opens_at: null,
    reg_closes_at: null,
    status_override: null,
    cover_image: null,
    what_to_bring: [],
    faqs: [],
    published: true,
  },
];

/** Spots taken per event (aggregate only, never names). */
export const sampleSpotsTaken: Record<string, number> = { "evt-upcoming": 37, "evt-conf": 0, "evt-past": 100 };

const s = (id: string, day: number, h1: number, h2: number, title: string, type: CampSession["type"], speaker: string | null = null): CampSession => ({
  id, event_id: "evt-upcoming", day_id: null,
  starts_at: sast(campStart + day, h1), ends_at: sast(campStart + day, h2),
  title, type, speaker_id: speaker, venue: "[VENUE ON SITE]", description: null, scripture: null, is_updated: false,
});

export const sampleSessions: CampSession[] = [
  s("ses-1", 0, 16, 18, "SAMPLE: Arrival and check-in", "other"),
  s("ses-2", 0, 18, 19, "SAMPLE: Supper", "meal"),
  s("ses-3", 0, 19, 21, "SAMPLE: Opening night", "worship", "spk-1"),
  s("ses-4", 1, 8, 9, "SAMPLE: Breakfast", "meal"),
  s("ses-5", 1, 9, 10.5, "SAMPLE: Morning session", "word", "spk-2"),
  s("ses-6", 1, 11, 12.5, "SAMPLE: Workshops", "workshop"),
  s("ses-7", 1, 14, 17, "SAMPLE: Camp games", "games"),
  s("ses-8", 1, 19, 21, "SAMPLE: Evening session", "word", "spk-1"),
  s("ses-9", 2, 8, 9, "SAMPLE: Breakfast", "meal"),
  s("ses-10", 2, 9.5, 11.5, "SAMPLE: Closing service", "worship", "spk-2"),
];

export const samplePosts: Post[] = [
  { id: "post-1", slug: "sample-welcome", title: "SAMPLE: Welcome to the new camp site", body_md: "This is a **sample post**. Real news from the youth team will show here.\n\n- Pinned posts stay at the top\n- Posts can have a cover photo", excerpt: "A sample post to show how news looks.", cover_image: null, category: "announcement", pinned: true, published_at: sast(-3, 10) },
  { id: "post-2", slug: "sample-registration-update", title: "SAMPLE: Registration update", body_md: "Sample text for a camp update.", excerpt: "Sample camp update.", cover_image: null, category: "camp_update", pinned: false, published_at: sast(-8, 10) },
  { id: "post-3", slug: "sample-camp-recap", title: "SAMPLE: Camp recap", body_md: "Sample text for a recap of last year's camp.", excerpt: "Sample recap.", cover_image: null, category: "recap", pinned: false, published_at: sast(-40, 10) },
];

export const sampleAnnouncement: Announcement = {
  id: "ann-1",
  message: "Preview: this site is showing SAMPLE data until the database is connected.",
  link: null,
  level: "info",
};

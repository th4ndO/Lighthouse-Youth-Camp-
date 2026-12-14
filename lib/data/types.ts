// Row shapes for public (non-personal) data. Mirrors supabase/migrations.

export type EventType = "camp" | "conference" | "day_event" | "weekend_retreat";

export type FaqItem = { q: string; a: string };

export type CampEvent = {
  id: string;
  slug: string;
  name: string;
  type: EventType;
  theme: string | null;
  year_tag: string | null;
  starts_at: string;
  ends_at: string;
  venue_name: string | null;
  venue_address: string | null;
  map_url: string | null;
  age_min: number | null;
  age_max: number | null;
  capacity: number | null;
  price_cents: number;
  deposit_cents: number | null;
  allow_pay_at_gate: boolean;
  included: string | null;
  departure_info: string | null;
  reg_opens_at: string | null;
  reg_closes_at: string | null;
  status_override: "closed" | "cancelled" | null;
  cover_image: string | null;
  what_to_bring: string[];
  faqs: FaqItem[];
  published: boolean;
};

export type SessionType = "worship" | "word" | "workshop" | "games" | "meal" | "free_time" | "prayer" | "other";

export type CampSession = {
  id: string;
  event_id: string;
  day_id: string | null;
  starts_at: string;
  ends_at: string;
  title: string;
  type: SessionType;
  speaker_id: string | null;
  venue: string | null;
  description: string | null;
  scripture: string | null;
  is_updated: boolean;
};

export type Speaker = {
  id: string;
  slug: string;
  name: string;
  title: string | null;
  church: string | null;
  bio: string | null;
  photo: string | null;
};

export type Leader = {
  id: string;
  name: string;
  role: string;
  bio: string | null;
  photo: string | null;
  is_lead: boolean;
  sort_order: number;
};

export type PostCategory = "announcement" | "camp_update" | "testimony" | "recap";

export type Post = {
  id: string;
  slug: string;
  title: string;
  body_md: string;
  excerpt: string | null;
  cover_image: string | null;
  category: PostCategory;
  pinned: boolean;
  published_at: string;
};

export type Announcement = {
  id: string;
  message: string;
  link: string | null;
  level: "info" | "urgent";
};

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  camp: "Camp",
  conference: "Conference",
  day_event: "Day event",
  weekend_retreat: "Weekend retreat",
};

export const POST_CATEGORY_LABELS: Record<PostCategory, string> = {
  announcement: "Announcement",
  camp_update: "Camp update",
  testimony: "Testimony",
  recap: "Recap",
};

export const SESSION_TYPE_LABELS: Record<SessionType, string> = {
  worship: "Worship",
  word: "Word",
  workshop: "Workshop",
  games: "Games",
  meal: "Meal",
  free_time: "Free time",
  prayer: "Prayer",
  other: "Other",
};

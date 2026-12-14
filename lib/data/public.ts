import "server-only";
import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from "@/lib/supabase/env";
import {
  sampleAnnouncement,
  sampleEvents,
  samplePosts,
  sampleSessions,
  sampleLeaders,
  sampleSpeakers,
  sampleSpotsTaken,
} from "./sample";
import type { Announcement, CampEvent, CampSession, Leader, Post, Speaker } from "./types";

/**
 * Public, non-personal reads. Uses the anon key with no cookies, so pages stay
 * static (ISR). Falls back to clearly-marked SAMPLE data while Supabase isn't
 * connected, so the site can be previewed for free.
 */
export const usingSampleData = !isSupabaseConfigured;

const db = () => createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });

const EVENT_COLS =
  "id, slug, name, type, theme, year_tag, starts_at, ends_at, venue_name, venue_address, map_url, age_min, age_max, capacity, price_cents, deposit_cents, allow_pay_at_gate, included, departure_info, reg_opens_at, reg_closes_at, status_override, cover_image, what_to_bring, faqs, published";

export type EventWithSpots = CampEvent & { spotsTaken: number };

async function withSpots(events: CampEvent[]): Promise<EventWithSpots[]> {
  if (usingSampleData) return events.map((e) => ({ ...e, spotsTaken: sampleSpotsTaken[e.id] ?? 0 }));
  if (!events.length) return [];
  const { data } = await db().rpc("event_spots_taken", { p_event_ids: events.map((e) => e.id) });
  const map = new Map<string, number>((data ?? []).map((r: { event_id: string; taken: number }) => [r.event_id, r.taken]));
  return events.map((e) => ({ ...e, spotsTaken: map.get(e.id) ?? 0 }));
}

export const getEvents = cache(async (): Promise<EventWithSpots[]> => {
  if (usingSampleData) return withSpots([...sampleEvents].sort((a, b) => a.starts_at.localeCompare(b.starts_at)));
  const { data, error } = await db().from("events").select(EVENT_COLS).eq("published", true).order("starts_at");
  if (error) throw error;
  return withSpots((data ?? []) as CampEvent[]);
});

/** Upcoming or live events, soonest first, and past events, most recent first. */
export const getEventGroups = cache(async () => {
  const now = Date.now();
  const all = await getEvents();
  const upcoming = all.filter((e) => Date.parse(e.ends_at) > now && e.status_override !== "cancelled");
  const past = all.filter((e) => Date.parse(e.ends_at) <= now).reverse();
  return { upcoming, past, next: upcoming[0] ?? null };
});

export const getEvent = cache(async (slug: string): Promise<EventWithSpots | null> => {
  const all = await getEvents();
  return all.find((e) => e.slug === slug) ?? null;
});

export const getSessionsForEvent = cache(async (eventId: string): Promise<CampSession[]> => {
  if (usingSampleData) return sampleSessions.filter((s) => s.event_id === eventId);
  const { data, error } = await db()
    .from("sessions")
    .select("id, event_id, day_id, starts_at, ends_at, title, type, speaker_id, venue, description, scripture, is_updated")
    .eq("event_id", eventId)
    .order("starts_at");
  if (error) throw error;
  return (data ?? []) as CampSession[];
});

/** Sermon notes and recording link (only loaded on the session page). */
export const getSessionNotes = cache(async (sessionId: string): Promise<{ notes_md: string | null; media_url: string | null } | null> => {
  if (usingSampleData) return null;
  const { data } = await db().from("sessions").select("notes_md, media_url").eq("id", sessionId).maybeSingle();
  return data;
});

export const getSpeakers = cache(async (): Promise<Speaker[]> => {
  if (usingSampleData) return sampleSpeakers;
  const { data, error } = await db().from("speakers").select("id, slug, name, title, church, bio, photo").order("name");
  if (error) throw error;
  return (data ?? []) as Speaker[];
});

/** About page leaders: the main leader / pastor first, then the team in the order the church set. */
export const getLeaders = cache(async (): Promise<Leader[]> => {
  if (usingSampleData) return sampleLeaders;
  const { data, error } = await db().from("leaders").select("id, name, role, bio, photo, is_lead, sort_order")
    .order("is_lead", { ascending: false }).order("sort_order").order("name");
  if (error) throw error;
  return (data ?? []) as Leader[];
});

export const getSpeaker = cache(async (slug: string) => (await getSpeakers()).find((s) => s.slug === slug) ?? null);

/** Sessions a speaker leads at upcoming events, with the event attached. */
export const getUpcomingSessionsForSpeaker = cache(async (speakerId: string) => {
  const { upcoming } = await getEventGroups();
  const lists = await Promise.all(upcoming.map(async (e) => ({ event: e, sessions: await getSessionsForEvent(e.id) })));
  return lists
    .map(({ event, sessions }) => ({ event, sessions: sessions.filter((s) => s.speaker_id === speakerId) }))
    .filter((x) => x.sessions.length);
});

/** Messages a speaker gave at past events that have notes or a recording. */
export const getPastMessagesForSpeaker = cache(async (speakerId: string) => {
  if (usingSampleData) return [];
  const { past } = await getEventGroups();
  if (!past.length) return [];
  const { data } = await db()
    .from("sessions")
    .select("id, event_id, starts_at, title, scripture, media_url, notes_md")
    .eq("speaker_id", speakerId)
    .in("event_id", past.map((e) => e.id))
    .or("media_url.not.is.null,notes_md.not.is.null")
    .order("starts_at", { ascending: false })
    .limit(30);
  const byId = new Map(past.map((e) => [e.id, e]));
  return (data ?? []).map((s) => ({ id: s.id, starts_at: s.starts_at, title: s.title, scripture: s.scripture as string | null, hasRecording: Boolean(s.media_url), event: byId.get(s.event_id)! }));
});

export const getPosts = cache(async (limit?: number): Promise<Post[]> => {
  let posts: Post[];
  if (usingSampleData) {
    posts = samplePosts;
  } else {
    const { data, error } = await db()
      .from("posts")
      .select("id, slug, title, body_md, excerpt, cover_image, category, pinned, published_at")
      .not("published_at", "is", null)
      .lte("published_at", new Date().toISOString())
      .order("published_at", { ascending: false })
      .limit(100);
    if (error) throw error;
    posts = (data ?? []) as Post[];
  }
  // Pinned first, then newest.
  const sorted = [...posts].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.published_at.localeCompare(a.published_at));
  return limit ? sorted.slice(0, limit) : sorted;
});

export const getPost = cache(async (slug: string) => (await getPosts()).find((p) => p.slug === slug) ?? null);

export const getActiveAnnouncement = cache(async (): Promise<Announcement | null> => {
  if (usingSampleData) return sampleAnnouncement;
  const { data } = await db()
    .from("announcements")
    .select("id, message, link, level")
    .order("level", { ascending: false }) // 'urgent' sorts before 'info'
    .order("active_from", { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data as Announcement | null) ?? null;
});

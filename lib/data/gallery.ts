import "server-only";
import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from "@/lib/supabase/env";

const db = () => createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });

export type Album = { id: string; slug: string; title: string; created_at: string; cover: string | null; count: number };
export type Photo = { id: string; url: string; width: number | null; height: number | null; caption: string | null };

/** Published albums (RLS hides the rest). Empty in sample mode: we never show made-up photos. */
export const getAlbums = cache(async (): Promise<Album[]> => {
  if (!isSupabaseConfigured) return [];
  const { data } = await db()
    .from("albums")
    .select("id, slug, title, created_at, photos(url, sort_order)")
    .eq("published", true)
    .order("created_at", { ascending: false });
  return (data ?? []).map((a) => {
    const photos = ((a.photos ?? []) as { url: string; sort_order: number }[]).sort((x, y) => x.sort_order - y.sort_order);
    return { id: a.id, slug: a.slug, title: a.title, created_at: a.created_at, cover: photos[0]?.url ?? null, count: photos.length };
  });
});

export const getAlbum = cache(async (slug: string) => {
  if (!isSupabaseConfigured) return null;
  const { data: album } = await db().from("albums").select("id, slug, title").eq("slug", slug).eq("published", true).maybeSingle();
  if (!album) return null;
  const { data } = await db().from("photos").select("id, url, width, height, caption").eq("album_id", album.id).order("sort_order");
  return { ...album, photos: (data ?? []) as Photo[] };
});

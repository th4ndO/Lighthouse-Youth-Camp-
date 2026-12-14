import type { Metadata } from "next";
import { createClient } from "@supabase/supabase-js";
import { PageHeader } from "@/components/content/page-header";
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from "@/lib/supabase/env";
import { formatShortDate } from "@/lib/utils";
import { TestimonyForm } from "./testimony-form";

// Low traffic and a tiny query: always fresh, so a moderator sees their change straight away.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Testimonies", description: "Stories of what God has done at camp." };

async function load() {
  if (!isSupabaseConfigured) return [];
  const sb = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
  const { data } = await sb.from("testimonies").select("id, name, body, approved_at, created_at").eq("status", "approved").order("approved_at", { ascending: false }).limit(50);
  return data ?? [];
}

export default async function TestimoniesPage() {
  const items = await load();
  return (
    <div className="mx-auto max-w-xl px-5 py-8">
      <PageHeader className="px-0" title="Testimonies" intro="What God has done at camp, in campers' own words." />
      {items.length === 0 ? (
        <p className="card">No stories yet. Be the first to share yours below.</p>
      ) : (
        <ul className="space-y-4">
          {items.map((t) => (
            <li key={t.id} className="card">
              <p className="whitespace-pre-line text-lg">{t.body}</p>
              <p className="mt-2 font-semibold">{t.name} · {formatShortDate(t.approved_at ?? t.created_at)}</p>
            </li>
          ))}
        </ul>
      )}
      <section className="mt-10" aria-labelledby="share">
        <h2 id="share" className="text-3xl">Share your story</h2>
        <div className="mt-3"><TestimonyForm /></div>
      </section>
    </div>
  );
}

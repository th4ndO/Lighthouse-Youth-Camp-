import type { Metadata } from "next";
import { createClient } from "@supabase/supabase-js";
import { PageHeader } from "@/components/content/page-header";
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from "@/lib/supabase/env";
import { formatShortDate } from "@/lib/utils";
import { PrayerForm } from "./prayer-form";

// Low traffic and a tiny query: always fresh, so a moderator sees their change straight away.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Prayer", description: "Send a prayer request to our prayer team." };

async function wall() {
  if (!isSupabaseConfigured) return [];
  const sb = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
  const { data } = await sb.rpc("prayer_wall", { p_limit: 30 });
  return (data ?? []) as { id: string; body: string; name: string | null; created_at: string }[];
}

export default async function PrayerPage() {
  const items = await wall();
  return (
    <div className="mx-auto max-w-xl px-5 py-8">
      <PageHeader className="px-0" title="Prayer" intro="Send a request to our prayer team. Only the team reads it, and requests are deleted after 90 days." />
      <PrayerForm />
      <section className="mt-10" aria-labelledby="wall">
        <h2 id="wall" className="text-3xl">Prayer wall</h2>
        {items.length === 0 ? (
          <p className="mt-2">Nothing on the wall yet.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {items.map((p) => (
              <li key={p.id} className="card">
                <p className="whitespace-pre-line">{p.body}</p>
                <p className="mt-1 text-sm font-semibold">{p.name ?? "Anonymous"} · {formatShortDate(p.created_at)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

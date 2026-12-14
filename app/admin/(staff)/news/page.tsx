import Link from "next/link";
import { Megaphone, Plus } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { formatShortDate, formatTime } from "@/lib/utils";

export const metadata = { title: "News" };

export default async function AdminNews({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  await requireRole(["admin", "editor"]);
  const { deleted } = await searchParams;
  const sb = await createClient();
  const { data: posts } = await sb
    .from("posts")
    .select("id, title, category, pinned, published_at, updated_at")
    .order("published_at", { ascending: false, nullsFirst: true });
  const now = Date.now();
  return (
    <div className="max-w-3xl">
      {deleted && <p role="status" className="mb-4 rounded-xl bg-sage px-4 py-3 font-semibold">✓ Post deleted.</p>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-5xl">News</h1>
        <span className="flex flex-wrap gap-2">
          <Button asChild variant="outline"><Link href="/admin/news/announcements"><Megaphone aria-hidden /> Announcement bar</Link></Button>
          <Button asChild><Link href="/admin/news/new"><Plus aria-hidden /> New post</Link></Button>
        </span>
      </div>
      {!posts?.length ? (
        <p className="card mt-6">No posts yet.</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {posts.map((p) => {
            const state = !p.published_at ? "Draft" : Date.parse(p.published_at) > now ? `Scheduled ${formatShortDate(p.published_at)} ${formatTime(p.published_at)}` : `Published ${formatShortDate(p.published_at)}`;
            return (
              <li key={p.id}>
                <Link href={`/admin/news/${p.id}`} className="card block hover:ring-4 hover:ring-mustard">
                  <span className="block text-lg font-semibold">{p.pinned && "📌 "}{p.title}</span>
                  <span className="text-sm">{state} · {p.category.replace("_", " ")}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

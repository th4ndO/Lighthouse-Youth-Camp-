import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ActionButton } from "@/components/admin/form";
import { formatShortDate, formatTime } from "@/lib/utils";
import { deletePrayer, setPrayerStatus } from "./actions";

export const metadata = { title: "Prayer requests" };

const LABEL = { new: "New", prayed: "Prayed for", public: "On the prayer wall", hidden: "Hidden" } as const;
const TABS = [
  { key: "open", label: "To pray for" },
  { key: "all", label: "All" },
] as const;

export default async function PrayerAdmin({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  await requireRole(["admin"]);
  const show = (await searchParams).show === "all" ? "all" : "open";
  const sb = await createClient();
  let q = sb.from("prayer_requests").select("id, body, name, share_publicly, status, created_at").order("created_at", { ascending: false }).limit(200);
  if (show === "open") q = q.eq("status", "new");
  const { data } = await q;
  const items = data ?? [];
  return (
    <div className="max-w-3xl">
      <h1 className="text-5xl">Prayer requests</h1>
      <p className="mt-2">Private to admins (the prayer team). Requests are deleted automatically 90 days after they&apos;re sent. Don&apos;t copy them anywhere else.</p>
      <nav aria-label="Filter" className="mt-4 flex gap-2">
        {TABS.map((t) => (
          <Link key={t.key} href={`/admin/prayer?show=${t.key}`} aria-current={show === t.key ? "page" : undefined}
            className={`inline-flex min-h-11 items-center rounded-full border-2 border-teal px-4 font-semibold ${show === t.key ? "bg-teal text-cream" : ""}`}>
            {t.label}
          </Link>
        ))}
      </nav>
      {items.length === 0 && <p className="card mt-6">{show === "open" ? "Nothing new. 🙏" : "No prayer requests yet."}</p>}
      <ul className="mt-6 space-y-3">
        {items.map((p) => (
          <li key={p.id} className="card">
            <p className="text-sm font-semibold uppercase tracking-widest">
              {LABEL[p.status as keyof typeof LABEL]} · {formatShortDate(p.created_at)} {formatTime(p.created_at)}
              {p.share_publicly ? " · OK to share" : " · Private"}
            </p>
            <p className="mt-1 whitespace-pre-line text-lg">{p.body}</p>
            <p className="text-sm">{p.name ?? "Anonymous"}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {(p.status === "new" || p.status === "hidden") && <ActionButton action={setPrayerStatus.bind(null, p.id, "prayed")} label="Prayed for" variant="secondary" />}
              {p.share_publicly && p.status !== "public" && <ActionButton action={setPrayerStatus.bind(null, p.id, "public")} label="Put on prayer wall" />}
              {p.status === "public" && <ActionButton action={setPrayerStatus.bind(null, p.id, "prayed")} label="Take off wall" />}
              {p.status !== "hidden" && <ActionButton action={setPrayerStatus.bind(null, p.id, "hidden")} label="Hide" variant="ghost" />}
              <ActionButton action={deletePrayer.bind(null, p.id)} label="Delete" variant="ghost" confirm="Delete this request for good?" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

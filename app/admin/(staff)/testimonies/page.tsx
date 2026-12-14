import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ActionButton } from "@/components/admin/form";
import { formatShortDate } from "@/lib/utils";
import { deleteTestimony, setTestimonyStatus } from "./actions";

export const metadata = { title: "Testimonies" };

const LABEL = { pending: "Waiting", approved: "Published", rejected: "Not published" } as const;

export default async function TestimoniesAdmin() {
  await requireRole(["admin", "editor"]);
  const { data } = await (await createClient()).from("testimonies").select("id, name, body, status, created_at").order("created_at", { ascending: false }).limit(200);
  const items = [...(data ?? [])].sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending"));
  return (
    <div className="max-w-3xl">
      <h1 className="text-5xl">Testimonies</h1>
      <p className="mt-2">Read each story before publishing. Remove other people&apos;s names or private details first: if it needs editing, ask the person to send it again.</p>
      {items.length === 0 && <p className="card mt-6">No testimonies yet.</p>}
      <ul className="mt-6 space-y-3">
        {items.map((t) => (
          <li key={t.id} className="card">
            <p className="text-sm font-semibold uppercase tracking-widest">{LABEL[t.status as keyof typeof LABEL]} · {formatShortDate(t.created_at)}</p>
            <p className="mt-1 whitespace-pre-line text-lg">{t.body}</p>
            <p className="font-semibold">{t.name}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {t.status !== "approved" && <ActionButton action={setTestimonyStatus.bind(null, t.id, "approved")} label="Publish" variant="secondary" />}
              {t.status === "approved" && <ActionButton action={setTestimonyStatus.bind(null, t.id, "pending")} label="Unpublish" />}
              {t.status === "pending" && <ActionButton action={setTestimonyStatus.bind(null, t.id, "rejected")} label="Don't publish" />}
              <ActionButton action={deleteTestimony.bind(null, t.id)} label="Delete" variant="ghost" confirm="Delete this testimony?" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

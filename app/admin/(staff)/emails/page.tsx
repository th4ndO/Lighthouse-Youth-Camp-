import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatShortDate, formatTime } from "@/lib/utils";

export const metadata = { title: "Emails" };

const sending = !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

export default async function Emails({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  await requireRole(["admin"]);
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const sb = await createClient();
  let q = sb.from("email_outbox").select("id, to_email, template, subject, status, error, created_at", { count: "exact" }).order("created_at", { ascending: false });
  const term = (sp.q ?? "").replace(/[^\p{L}\p{N}@.\- ]/gu, "").trim();
  if (term) q = q.or(`to_email.ilike.%${term}%,subject.ilike.%${term}%`);
  const { data, count } = await q.range((page - 1) * 50, page * 50 - 1);
  return (
    <div className="max-w-5xl">
      <h1 className="text-5xl">Emails</h1>
      {sending ? (
        <p className="mt-2">Emails are being sent. This is a record of everything the site sent.</p>
      ) : (
        <p role="note" className="mt-3 rounded-xl bg-mustard px-4 py-3 font-semibold">
          Emails are only being logged here, not sent: no email service is connected yet (see ADMIN-GUIDE.md). Open an email to copy its link and pass it on by hand if needed.
        </p>
      )}
      <form className="mt-4 flex flex-wrap items-end gap-2">
        <label className="block">
          <span className="block font-semibold">Search</span>
          <input name="q" defaultValue={sp.q} placeholder="Email address or subject" className="mt-1.5 h-12 w-72 max-w-full rounded-xl border-2 border-teal/25 bg-white px-3" />
        </label>
        <button className="h-12 rounded-full bg-teal px-5 font-semibold text-cream">Search</button>
      </form>
      <ul className="mt-4 space-y-2">
        {(data ?? []).map((e) => (
          <li key={e.id}>
            <Link href={`/admin/emails/${e.id}`} className="card block py-3 hover:ring-4 hover:ring-mustard">
              <span className="block font-semibold">{e.subject}</span>
              <span className="text-sm">
                To {e.to_email} · {formatShortDate(e.created_at)} {formatTime(e.created_at)} ·{" "}
                <span className={e.status === "failed" ? "font-bold" : ""}>{e.status === "failed" ? `FAILED: ${e.error ?? ""}` : e.status}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {!data?.length && <p className="card mt-4">No emails yet.</p>}
      <div className="mt-4 flex gap-3">
        {page > 1 && <Link href={`?page=${page - 1}${sp.q ? `&q=${encodeURIComponent(sp.q)}` : ""}`} className="underline">← Newer</Link>}
        {(count ?? 0) > page * 50 && <Link href={`?page=${page + 1}${sp.q ? `&q=${encodeURIComponent(sp.q)}` : ""}`} className="underline">Older →</Link>}
      </div>
    </div>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatShortDate, formatTime } from "@/lib/utils";

export const metadata = { title: "Email" };

export default async function EmailView({ params }: { params: Promise<{ id: string }> }) {
  await requireRole(["admin"]);
  const { id } = await params;
  const sb = await createClient();
  const { data: e } = await sb.from("email_outbox").select("*").eq("id", id).maybeSingle();
  if (!e) notFound();
  return (
    <div className="max-w-3xl">
      <Link href="/admin/emails" className="font-semibold underline">← Emails</Link>
      <h1 className="mt-2 text-4xl">{e.subject}</h1>
      <p className="mt-1">To {e.to_email} · {formatShortDate(e.created_at)} {formatTime(e.created_at)} · {e.status}{e.error ? `: ${e.error}` : ""}</p>
      {e.registration_id && <p><Link href={`/admin/registrations/${e.registration_id}`} className="underline">Open registration</Link></p>}
      {e.status === "logged" && <p className="mt-2 text-sm font-semibold">Not sent. Links in it are private to this person: only share them with them.</p>}
      {/* sandbox: no scripts, no same-origin access. Email HTML is our own template output. */}
      <iframe title="Email preview" sandbox="allow-popups allow-popups-to-escape-sandbox" srcDoc={e.html ?? ""} className="mt-4 h-[80vh] w-full rounded-2xl border-2 border-teal/15 bg-white" />
    </div>
  );
}

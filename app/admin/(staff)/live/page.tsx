import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { pickEvent } from "@/lib/admin/events";
import { EventPicker } from "@/components/admin/event-picker";
import { ActionButton } from "@/components/admin/form";
import { formatShortDate, formatTime } from "@/lib/utils";
import { createPoll, deletePoll, deleteQuestion, setPollStatus, setQuestionStatus } from "./actions";
import { PollForm } from "./poll-form";

export const metadata = { title: "Live Q&A and polls" };

const Q_LABEL = { pending: "Waiting", approved: "On the board", answered: "Answered", hidden: "Hidden" } as const;

export default async function LiveAdmin({ searchParams }: { searchParams: Promise<{ event?: string; session?: string }> }) {
  await requireRole(["admin", "editor"]);
  const sp = await searchParams;
  const sb = await createClient();
  const { events, event } = await pickEvent(sb, sp.event);
  if (!event) return <p className="card max-w-xl">No events yet.</p>;
  const { data: sessions } = await sb.from("sessions").select("id, title, starts_at, ends_at, type").eq("event_id", event.id).order("starts_at");
  const list = sessions ?? [];
  const now = Date.now();
  // Default: the session that's on now, else the next one, else the first.
  const current =
    list.find((s) => s.id === sp.session) ??
    list.find((s) => Date.parse(s.starts_at) <= now && now < Date.parse(s.ends_at)) ??
    list.find((s) => Date.parse(s.starts_at) > now) ??
    list[0];

  const ids = list.map((s) => s.id);
  const { data: pendingRows } = ids.length
    ? await sb.from("questions").select("session_id").in("session_id", ids).eq("status", "pending")
    : { data: [] as { session_id: string }[] };
  const pending = new Map<string, number>();
  for (const r of pendingRows ?? []) pending.set(r.session_id, (pending.get(r.session_id) ?? 0) + 1);

  const [{ data: questions }, { data: polls }] = current
    ? await Promise.all([
        sb.from("questions").select("id, body, name, status, created_at").eq("session_id", current.id).order("created_at"),
        sb.from("polls").select("id, question, options, status, show_results").eq("session_id", current.id).order("created_at"),
      ])
    : [{ data: [] }, { data: [] }];
  const results = await Promise.all((polls ?? []).map(async (p) => ((await sb.rpc("poll_results", { p_poll_id: p.id })).data ?? {}) as Record<string, number>));

  const order = { pending: 0, approved: 1, answered: 2, hidden: 3 } as const;
  const qs = [...(questions ?? [])].sort((a, b) => order[a.status as keyof typeof order] - order[b.status as keyof typeof order]);

  return (
    <div className="max-w-3xl">
      <h1 className="text-5xl">Live Q&amp;A and polls</h1>
      <p className="mt-2">Questions only appear on phones and the screen once you put them on the board.</p>
      <div className="mt-4"><EventPicker events={events} current={event.id} action="/admin/live" /></div>

      {list.length === 0 ? (
        <p className="card mt-6">This event has no sessions yet. Add them in Programme.</p>
      ) : (
        <form action="/admin/live" className="mt-4 flex flex-wrap items-end gap-2">
          <input type="hidden" name="event" value={event.id} />
          <label className="block w-full min-w-0 sm:w-auto">
            <span className="block font-semibold">Session</span>
            <select name="session" defaultValue={current?.id} className="mt-1.5 h-12 w-full max-w-full rounded-xl border-2 border-teal/25 bg-white px-3 sm:w-auto">
              {list.map((s) => (
                <option key={s.id} value={s.id}>
                  {formatShortDate(s.starts_at)} {formatTime(s.starts_at)} · {s.title}{pending.get(s.id) ? ` (${pending.get(s.id)} waiting)` : ""}
                </option>
              ))}
            </select>
          </label>
          <button className="h-12 rounded-full border-2 border-teal px-4 font-semibold">Show</button>
        </form>
      )}

      {current && (
        <>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={`/live/${current.id}`} target="_blank" className="inline-flex min-h-11 items-center rounded-full border-2 border-teal px-4 font-semibold">Phone page</Link>
            <Link href={`/screen/${current.id}`} target="_blank" className="inline-flex min-h-11 items-center rounded-full bg-teal px-4 font-semibold text-cream">Open projector screen</Link>
          </div>

          <section className="mt-8" aria-labelledby="q-h">
            <h2 id="q-h" className="text-3xl">Questions ({qs.length})</h2>
            {qs.length === 0 && <p className="mt-2">None yet. Refresh this page to check for new ones.</p>}
            <ul className="mt-3 space-y-3">
              {qs.map((q) => (
                <li key={q.id} className={`card ${q.status === "hidden" ? "opacity-60" : ""}`}>
                  <p className="text-sm font-semibold uppercase tracking-widest">{Q_LABEL[q.status as keyof typeof Q_LABEL]} · {formatTime(q.created_at)}</p>
                  <p className="mt-1 text-lg">{q.body}</p>
                  <p className="text-sm">{q.name ?? "Anonymous"}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {q.status !== "approved" && <ActionButton action={setQuestionStatus.bind(null, q.id, "approved")} label="Put on board" variant="secondary" />}
                    {q.status !== "answered" && q.status !== "pending" && <ActionButton action={setQuestionStatus.bind(null, q.id, "answered")} label="Mark answered" />}
                    {q.status !== "hidden" && <ActionButton action={setQuestionStatus.bind(null, q.id, "hidden")} label="Hide" />}
                    <ActionButton action={deleteQuestion.bind(null, q.id)} label="Delete" variant="ghost" confirm="Delete this question?" />
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-10" aria-labelledby="p-h">
            <h2 id="p-h" className="text-3xl">Polls</h2>
            <ul className="mt-3 space-y-3">
              {(polls ?? []).map((p, i) => {
                const opts = p.options as string[];
                const counts = opts.map((_, j) => Number(results[i]?.[j] ?? 0));
                const total = counts.reduce((a, b) => a + b, 0);
                return (
                  <li key={p.id} className="card">
                    <p className="text-sm font-semibold uppercase tracking-widest">{p.status === "open" ? "Open" : p.status === "closed" ? "Closed" : "Draft"} · {total} vote{total === 1 ? "" : "s"}{p.show_results ? "" : " · results hidden from phones"}</p>
                    <p className="mt-1 text-lg font-semibold">{p.question}</p>
                    <ul className="mt-2 space-y-1">
                      {opts.map((o, j) => <li key={j}>{o}: <strong>{counts[j]}</strong></li>)}
                    </ul>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {p.status !== "open" && <ActionButton action={setPollStatus.bind(null, p.id, "open")} label={p.status === "closed" ? "Re-open" : "Open"} variant="secondary" />}
                      {p.status === "open" && <ActionButton action={setPollStatus.bind(null, p.id, "closed")} label="Close" variant="secondary" />}
                      <ActionButton action={deletePoll.bind(null, p.id)} label="Delete" variant="ghost" confirm="Delete this poll and its votes?" />
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="card mt-4">
              <h3 className="font-sans text-xl font-bold normal-case">New poll</h3>
              <div className="mt-3"><PollForm action={createPoll.bind(null, current.id)} /></div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

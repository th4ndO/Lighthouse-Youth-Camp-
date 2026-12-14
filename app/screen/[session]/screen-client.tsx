"use client";
import { PollBars, useLiveState } from "@/components/live/live-shared";
import type { LiveState } from "@/lib/interaction/live";

export function ScreenClient({
  sessionId, title, speaker, joinUrl, qr, initial,
}: { sessionId: string; title: string; speaker: string | null; joinUrl: string; qr: string; initial: LiveState }) {
  const [state] = useLiveState(sessionId, initial, 5_000, true);
  const poll = state.polls.find((p) => p.status === "open") ?? state.polls[0];
  const questions = state.questions.filter((q) => q.status === "approved");
  return (
    <main className="grid min-h-dvh grid-cols-[1fr_340px] gap-10 bg-teal p-10 text-cream">
      <div className="min-w-0">
        <p className="text-2xl font-semibold uppercase tracking-widest text-mustard">{speaker ?? "Live"}</p>
        <h1 className="mt-2 text-7xl">{title}</h1>
        {poll && poll.status === "open" && (
          <section className="mt-10 rounded-card bg-cream p-8 text-teal">
            <h2 className="font-sans text-4xl font-bold normal-case">{poll.question}</h2>
            {poll.counts ? <PollBars poll={poll} large /> : <p className="mt-4 text-2xl">Vote on your phone. Results are hidden for this poll.</p>}
          </section>
        )}
        <section className="mt-10">
          <h2 className="text-5xl">Questions</h2>
          {questions.length === 0 ? (
            <p className="mt-4 text-3xl">Scan the code to ask the speaker a question.</p>
          ) : (
            <ul className="mt-6 space-y-5">
              {questions.slice(-4).map((q) => (
                <li key={q.id} className="rounded-card bg-cream/10 p-6">
                  <p className="text-3xl leading-snug">{q.body}</p>
                  <p className="mt-2 text-xl text-mustard">{q.name ?? "Anonymous"}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <aside className="self-start rounded-card bg-white p-6 text-center text-teal">
        <div className="mx-auto w-full [&_svg]:h-auto [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} />
        <p className="mt-3 text-2xl font-bold">Ask &amp; vote</p>
        <p className="mt-1 break-all text-base">{joinUrl.replace(/^https?:\/\//, "")}</p>
      </aside>
    </main>
  );
}

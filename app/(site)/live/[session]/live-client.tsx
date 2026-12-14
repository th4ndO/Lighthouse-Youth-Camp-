"use client";
import { useState, useTransition } from "react";
import { AdminForm, Area, Input } from "@/components/admin/form";
import { Button } from "@/components/ui/button";
import { Honeypot } from "@/components/forms/honeypot";
import type { LivePoll, LiveState } from "@/lib/interaction/live";
import { askQuestion, vote } from "./actions";
import { PollBars, useLiveState } from "@/components/live/live-shared";

function PollCard({ poll, onVoted }: { poll: LivePoll; onVoted: () => void }) {
  const [msg, setMsg] = useState<string>();
  const [pending, start] = useTransition();
  const voted = poll.myVote !== null;
  return (
    <section className="card" aria-labelledby={`poll-${poll.id}`}>
      <p className="text-sm font-semibold uppercase tracking-widest">{poll.status === "open" ? "Poll · open" : "Poll · closed"}</p>
      <h3 id={`poll-${poll.id}`} className="mt-1 font-sans text-xl font-bold normal-case">{poll.question}</h3>
      {poll.status === "open" && !voted ? (
        <div className="mt-3 grid gap-2">
          {poll.options.map((o, i) => (
            <Button
              key={i}
              variant="outline"
              disabled={pending}
              className="justify-start whitespace-normal text-left"
              onClick={() =>
                start(async () => {
                  const fd = new FormData();
                  fd.set("poll_id", poll.id);
                  fd.set("option", String(i));
                  const r = await vote({}, fd);
                  setMsg(r.error ?? r.ok);
                  onVoted();
                })
              }
            >
              {o}
            </Button>
          ))}
        </div>
      ) : poll.counts ? (
        <PollBars poll={poll} />
      ) : (
        <p className="mt-2">{voted ? "Thanks for voting. Results will show on the screen." : "This poll is closed."}</p>
      )}
      {msg && <p role="status" className="mt-2 font-semibold">{msg}</p>}
    </section>
  );
}

export function LiveClient({ sessionId, initial }: { sessionId: string; initial: LiveState }) {
  const [state, refresh] = useLiveState(sessionId, initial, 10_000);
  const [formKey, setFormKey] = useState(0);
  return (
    <div className="mt-8 space-y-8">
      {state.polls.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-3xl">Polls</h2>
          {state.polls.map((p) => <PollCard key={p.id} poll={p} onVoted={refresh} />)}
        </div>
      )}

      <section aria-labelledby="ask">
        <h2 id="ask" className="text-3xl">Ask the speaker</h2>
        {state.acceptingQuestions ? (
          <div key={formKey} className="card mt-3">
            <AdminForm action={askQuestion.bind(null, sessionId)} submitLabel="Send question" pendingLabel="Sending…" doneLabel="Ask another" onDone={() => setFormKey((k) => k + 1)}>
              <Area name="body" label="Your question" rows={3} maxLength={280} required />
              <Input name="name" label="Your first name" optional hint="Leave blank to ask anonymously." maxLength={40} />
              <Honeypot />
            </AdminForm>
          </div>
        ) : (
          <p className="mt-2">Questions open 30 minutes before the session starts.</p>
        )}
      </section>

      <section aria-labelledby="qs">
        <h2 id="qs" className="text-3xl">Questions</h2>
        {state.questions.length === 0 ? (
          <p className="mt-2">No questions on the board yet.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {state.questions.map((q) => (
              <li key={q.id} className={`card ${q.status === "answered" ? "opacity-70" : ""}`}>
                <p className="text-lg">{q.body}</p>
                <p className="mt-1 text-sm font-semibold">{q.name ?? "Anonymous"}{q.status === "answered" ? " · Answered" : ""}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

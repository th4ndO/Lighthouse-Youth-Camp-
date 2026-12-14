import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export type LiveQuestion = { id: string; body: string; name: string | null; status: "approved" | "answered"; created_at: string };
export type LivePoll = {
  id: string;
  question: string;
  options: string[];
  status: "open" | "closed";
  show_results: boolean;
  counts: number[] | null; // null when results are hidden
  total: number;
  myVote: number | null;
};
export type LiveState = { questions: LiveQuestion[]; polls: LivePoll[]; acceptingQuestions: boolean };

const BEFORE_MS = 30 * 60_000;
const AFTER_MS = 2 * 60 * 60_000;

/** Questions are taken from 30 min before a session until 2 h after it ends. */
export function questionsOpen(s: { starts_at: string; ends_at: string }, now = Date.now()) {
  return now >= Date.parse(s.starts_at) - BEFORE_MS && now <= Date.parse(s.ends_at) + AFTER_MS;
}

export async function getLiveSession(sessionId: string) {
  if (!isSupabaseConfigured || !/^[0-9a-f-]{36}$/i.test(sessionId)) return null;
  const { data } = await createAdminClient()
    .from("sessions")
    .select("id, title, type, starts_at, ends_at, venue, speaker:speakers(name), event:events!inner(id, slug, name, published)")
    .eq("id", sessionId)
    .eq("event.published", true)
    .maybeSingle();
  if (!data) return null;
  return data as unknown as {
    id: string; title: string; type: string; starts_at: string; ends_at: string; venue: string | null;
    speaker: { name: string } | null; event: { id: string; slug: string; name: string };
  };
}

export async function getLiveState(sessionId: string, voter: string | null, opts: { forScreen?: boolean } = {}): Promise<LiveState> {
  const session = await getLiveSession(sessionId);
  if (!session) return { questions: [], polls: [], acceptingQuestions: false };
  const sb = createAdminClient();
  const [{ data: qs }, { data: ps }] = await Promise.all([
    sb.from("questions").select("id, body, name, status, created_at").eq("session_id", sessionId).in("status", ["approved", "answered"]).order("created_at"),
    sb.from("polls").select("id, question, options, status, show_results").eq("session_id", sessionId).neq("status", "draft").order("created_at", { ascending: false }),
  ]);
  const polls = await Promise.all(
    (ps ?? []).map(async (p) => {
      const options = p.options as string[];
      const { data: res } = await sb.rpc("poll_results", { p_poll_id: p.id });
      const map = (res ?? {}) as Record<string, number>;
      const counts = options.map((_, i) => Number(map[i] ?? 0));
      let myVote: number | null = null;
      if (voter) {
        const { data: v } = await sb.from("poll_votes").select("option_index").eq("poll_id", p.id).eq("voter_hash", voter).maybeSingle();
        myVote = v?.option_index ?? null;
      }
      // Results show once you've voted, when the poll closes, or on the projector.
      const reveal = p.show_results && (opts.forScreen || myVote !== null || p.status === "closed");
      return {
        id: p.id, question: p.question, options, status: p.status, show_results: p.show_results,
        counts: reveal ? counts : null, total: counts.reduce((a, b) => a + b, 0), myVote,
      } as LivePoll;
    }),
  );
  return { questions: (qs ?? []) as LiveQuestion[], polls, acceptingQuestions: questionsOpen(session) };
}

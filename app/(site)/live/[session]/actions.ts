"use server";
import { allowSubmit, isBot, voterHash } from "@/lib/interaction/guard";
import { getLiveSession, questionsOpen } from "@/lib/interaction/live";
import { createAdminClient } from "@/lib/supabase/admin";
import { fieldErrors } from "@/lib/validation/registration";
import { questionSchema, voteSchema } from "@/lib/validation/interaction";
import type { AdminState } from "@/lib/admin/state";

export async function askQuestion(sessionId: string, _: AdminState, fd: FormData): Promise<AdminState> {
  const parsed = questionSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: "Check your question.", fields: fieldErrors(parsed.error) };
  if (isBot(fd)) return { ok: "Thanks! A leader will look at it." };
  const session = await getLiveSession(sessionId);
  if (!session) return { error: "This session isn't taking questions." };
  if (!questionsOpen(session)) return { error: "Questions for this session are closed." };
  if (!(await allowSubmit("question", 10))) return { error: "You've sent a lot of questions. Try again a bit later." };
  const { error } = await createAdminClient().from("questions").insert({ session_id: sessionId, ...parsed.data });
  if (error) return { error: "Couldn't send. Try again." };
  return { ok: "Thanks! A leader will check it before it shows up." };
}

export async function vote(_: AdminState, fd: FormData): Promise<AdminState> {
  const parsed = voteSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: "Pick an option." };
  const sb = createAdminClient();
  const { data: poll } = await sb.from("polls").select("id, status, options").eq("id", parsed.data.poll_id).maybeSingle();
  if (!poll || poll.status !== "open") return { error: "This poll is closed." };
  if (parsed.data.option >= (poll.options as string[]).length) return { error: "Pick an option." };
  if (!(await allowSubmit("vote", 60))) return { error: "Too many votes from this network. Try again later." };
  const { error } = await sb.from("poll_votes").insert({ poll_id: poll.id, option_index: parsed.data.option, voter_hash: await voterHash() });
  if (error?.code === "23505") return { ok: "You've already voted." };
  if (error) return { error: "Couldn't save your vote. Try again." };
  return { ok: "Vote counted." };
}

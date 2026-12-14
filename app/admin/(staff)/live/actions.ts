"use server";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dbError, formObject, invalid } from "@/lib/admin/server";
import type { AdminState } from "@/lib/admin/state";
import { pollSchema } from "@/lib/validation/interaction";

const PATH = "/admin/live";
type QStatus = "pending" | "approved" | "answered" | "hidden";

export async function setQuestionStatus(id: string, status: QStatus): Promise<AdminState> {
  await requireRole(["admin", "editor"]);
  const { error } = await (await createClient()).from("questions").update({ status }).eq("id", id);
  if (error) return dbError(error);
  revalidatePath(PATH);
  return { ok: "Done." };
}

export async function deleteQuestion(id: string): Promise<AdminState> {
  await requireRole(["admin", "editor"]);
  const { error } = await (await createClient()).from("questions").delete().eq("id", id);
  if (error) return dbError(error);
  revalidatePath(PATH);
  return { ok: "Deleted." };
}

export async function createPoll(sessionId: string, _: AdminState, fd: FormData): Promise<AdminState> {
  await requireRole(["admin", "editor"]);
  const raw = formObject(fd);
  const parsed = pollSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error);
  const { error } = await (await createClient()).from("polls").insert({
    session_id: sessionId,
    question: parsed.data.question,
    options: parsed.data.options,
    show_results: raw.show_results === "on",
    status: raw.open_now === "on" ? "open" : "draft",
  });
  if (error) return dbError(error);
  revalidatePath(PATH);
  return { ok: raw.open_now === "on" ? "Poll is open." : "Poll saved as a draft." };
}

export async function setPollStatus(id: string, status: "draft" | "open" | "closed"): Promise<AdminState> {
  await requireRole(["admin", "editor"]);
  const { error } = await (await createClient()).from("polls").update({ status }).eq("id", id);
  if (error) return dbError(error);
  revalidatePath(PATH);
  return { ok: status === "open" ? "Opened." : status === "closed" ? "Closed." : "Done." };
}

export async function deletePoll(id: string): Promise<AdminState> {
  await requireRole(["admin", "editor"]);
  const { error } = await (await createClient()).from("polls").delete().eq("id", id);
  if (error) return dbError(error);
  revalidatePath(PATH);
  return { ok: "Deleted." };
}

"use server";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dbError } from "@/lib/admin/server";
import type { AdminState } from "@/lib/admin/state";

function refresh() {
  revalidatePath("/admin/testimonies");
  revalidatePath("/testimonies");
}

export async function setTestimonyStatus(id: string, status: "approved" | "rejected" | "pending"): Promise<AdminState> {
  await requireRole(["admin", "editor"]);
  const { error } = await (await createClient())
    .from("testimonies")
    .update({ status, approved_at: status === "approved" ? new Date().toISOString() : null })
    .eq("id", id);
  if (error) return dbError(error);
  refresh();
  return { ok: status === "approved" ? "Published." : "Done." };
}

export async function deleteTestimony(id: string): Promise<AdminState> {
  await requireRole(["admin", "editor"]);
  const { error } = await (await createClient()).from("testimonies").delete().eq("id", id);
  if (error) return dbError(error);
  refresh();
  return { ok: "Deleted." };
}

"use server";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dbError, formObject, invalid, refreshPublic, uploadImage } from "@/lib/admin/server";
import type { AdminState } from "@/lib/admin/state";
import { leaderSchema } from "@/lib/validation/admin";

export async function saveLeader(id: string | null, _: AdminState, fd: FormData): Promise<AdminState> {
  await requireRole(["admin", "editor"]);
  const parsed = leaderSchema.safeParse(formObject(fd));
  if (!parsed.success) return invalid(parsed.error);
  const img = await uploadImage(fd, "photo", "leaders");
  if (typeof img === "object") return img;
  const row = { ...parsed.data, ...(img ? { photo: img } : {}), updated_at: new Date().toISOString() };
  const sb = await createClient();
  // Only one main leader: ticking the box here moves it from whoever had it.
  if (row.is_lead) {
    const clear = sb.from("leaders").update({ is_lead: false }).eq("is_lead", true);
    const { error } = id ? await clear.neq("id", id) : await clear;
    if (error) return dbError(error);
  }
  if (id) {
    const { error } = await sb.from("leaders").update(row).eq("id", id);
    if (error) return dbError(error, "leader");
    refreshPublic();
    return { ok: "Saved." };
  }
  const { error } = await sb.from("leaders").insert(row);
  if (error) return dbError(error, "leader");
  refreshPublic();
  redirect("/admin/leaders?saved=1");
}

export async function deleteLeader(id: string): Promise<AdminState> {
  await requireRole(["admin", "editor"]);
  const sb = await createClient();
  const { error } = await sb.from("leaders").delete().eq("id", id);
  if (error) return dbError(error);
  refreshPublic();
  redirect("/admin/leaders?deleted=1");
}

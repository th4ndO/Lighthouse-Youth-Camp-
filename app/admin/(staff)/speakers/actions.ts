"use server";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dbError, formObject, invalid, refreshPublic, uploadImage } from "@/lib/admin/server";
import type { AdminState } from "@/lib/admin/state";
import { speakerSchema } from "@/lib/validation/admin";

export async function saveSpeaker(id: string | null, _: AdminState, fd: FormData): Promise<AdminState> {
  await requireRole(["admin", "editor"]);
  const parsed = speakerSchema.safeParse(formObject(fd));
  if (!parsed.success) return invalid(parsed.error);
  const img = await uploadImage(fd, "photo", "speakers");
  if (typeof img === "object") return img;
  const row = { ...parsed.data, ...(img ? { photo: img } : {}), updated_at: new Date().toISOString() };
  const sb = await createClient();
  if (id) {
    const { error } = await sb.from("speakers").update(row).eq("id", id);
    if (error) return dbError(error, "speaker");
    refreshPublic();
    return { ok: "Saved." };
  }
  const { error } = await sb.from("speakers").insert(row);
  if (error) return dbError(error, "speaker");
  refreshPublic();
  redirect("/admin/speakers?saved=1");
}

export async function deleteSpeaker(id: string): Promise<AdminState> {
  await requireRole(["admin", "editor"]);
  const sb = await createClient();
  // Sessions keep their slot; the speaker link is cleared (on delete set null).
  const { error } = await sb.from("speakers").delete().eq("id", id);
  if (error) return dbError(error);
  refreshPublic();
  redirect("/admin/speakers?deleted=1");
}

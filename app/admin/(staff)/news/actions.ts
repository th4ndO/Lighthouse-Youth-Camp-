"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dbError, formObject, invalid, refreshPublic, uploadImage } from "@/lib/admin/server";
import type { AdminState } from "@/lib/admin/state";
import { announcementSchema, postSchema } from "@/lib/validation/admin";

export async function savePost(id: string | null, _: AdminState, fd: FormData): Promise<AdminState> {
  await requireRole(["admin", "editor"]);
  const raw = formObject(fd);
  const mode = raw.publish_mode ?? "draft";
  if (mode === "schedule" && !raw.published_at) return { error: "Pick when to publish.", fields: { published_at: "Required for scheduled posts" } };
  const parsed = postSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error);
  const img = await uploadImage(fd, "cover_image", "news");
  if (typeof img === "object") return img;

  const sb = await createClient();
  let published_at: string | null = null;
  if (mode === "now") {
    // Keep the original date when re-saving an already-published post.
    const prev = id ? (await sb.from("posts").select("published_at").eq("id", id).single()).data?.published_at : null;
    published_at = prev && Date.parse(prev) <= Date.now() ? prev : new Date().toISOString();
  } else if (mode === "schedule") published_at = parsed.data.published_at;

  const row = { ...parsed.data, published_at, ...(img ? { cover_image: img } : {}), updated_at: new Date().toISOString() };
  if (id) {
    const { error } = await sb.from("posts").update(row).eq("id", id);
    if (error) return dbError(error, "post");
    refreshPublic();
    return { ok: mode === "draft" ? "Saved as a draft." : "Saved." };
  }
  const { data, error } = await sb.from("posts").insert(row).select("id").single();
  if (error) return dbError(error, "post");
  refreshPublic();
  redirect(`/admin/news/${data.id}?created=1`);
}

export async function deletePost(id: string): Promise<AdminState> {
  await requireRole(["admin", "editor"]);
  const sb = await createClient();
  const { error } = await sb.from("posts").delete().eq("id", id);
  if (error) return dbError(error);
  refreshPublic();
  redirect("/admin/news?deleted=1");
}

export async function saveAnnouncement(_: AdminState, fd: FormData): Promise<AdminState> {
  await requireRole(["admin", "editor"]);
  const parsed = announcementSchema.safeParse(formObject(fd));
  if (!parsed.success) return invalid(parsed.error);
  const sb = await createClient();
  const { active_from, ...rest } = parsed.data;
  const { error } = await sb.from("announcements").insert({ ...rest, active_from: active_from ?? new Date().toISOString() });
  if (error) return dbError(error);
  refreshPublic();
  revalidatePath("/admin/news/announcements");
  return { ok: "Announcement added." };
}

export async function endAnnouncement(id: string): Promise<AdminState> {
  await requireRole(["admin", "editor"]);
  const sb = await createClient();
  const { error } = await sb.from("announcements").update({ active_to: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", id);
  if (error) return dbError(error);
  refreshPublic();
  revalidatePath("/admin/news/announcements");
  return { ok: "Ended." };
}

export async function deleteAnnouncement(id: string): Promise<AdminState> {
  await requireRole(["admin", "editor"]);
  const sb = await createClient();
  const { error } = await sb.from("announcements").delete().eq("id", id);
  if (error) return dbError(error);
  refreshPublic();
  revalidatePath("/admin/news/announcements");
  return { ok: "Deleted." };
}

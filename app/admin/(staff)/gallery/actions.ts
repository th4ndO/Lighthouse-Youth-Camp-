"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dbError, formObject, invalid } from "@/lib/admin/server";
import type { AdminState } from "@/lib/admin/state";
import { EXT, sniffFileType } from "@/lib/files";
import { albumSchema } from "@/lib/validation/interaction";

const MAX = 4 * 1024 * 1024;

function refresh(id?: string) {
  revalidatePath("/admin/gallery");
  if (id) revalidatePath(`/admin/gallery/${id}`);
  revalidatePath("/gallery", "layout");
}

export async function saveAlbum(id: string | null, _: AdminState, fd: FormData): Promise<AdminState> {
  await requireRole(["admin", "editor"]);
  const parsed = albumSchema.safeParse(formObject(fd));
  if (!parsed.success) return invalid(parsed.error);
  const sb = await createClient();
  if (id) {
    const { error } = await sb.from("albums").update(parsed.data).eq("id", id);
    if (error) return dbError(error, "album");
    refresh(id);
    return { ok: "Saved." };
  }
  const { data, error } = await sb.from("albums").insert(parsed.data).select("id").single();
  if (error) return dbError(error, "album");
  refresh();
  redirect(`/admin/gallery/${data.id}`);
}

/** One photo per call, so each request stays under the upload size limit. */
export async function addPhoto(albumId: string, fd: FormData): Promise<AdminState> {
  await requireRole(["admin", "editor"]);
  if (fd.get("consent") !== "on") return { error: "Confirm the photo check first." };
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "No file." };
  if (file.size > MAX) return { error: `${file.name}: over 4 MB.` };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffFileType(bytes);
  if (!type || type === "application/pdf") return { error: `${file.name}: not a JPG, PNG or WebP.` };
  const sb = await createClient();
  const path = `gallery/${albumId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${EXT[type]}`;
  const up = await sb.storage.from("media").upload(path, bytes, { contentType: type, cacheControl: "31536000" });
  if (up.error) return { error: `${file.name}: upload failed.` };
  const url = sb.storage.from("media").getPublicUrl(path).data.publicUrl;
  const w = Number(fd.get("width")) || null;
  const h = Number(fd.get("height")) || null;
  const { count } = await sb.from("photos").select("id", { count: "exact", head: true }).eq("album_id", albumId);
  const { error } = await sb.from("photos").insert({ album_id: albumId, url, path, width: w, height: h, sort_order: count ?? 0 });
  if (error) {
    await sb.storage.from("media").remove([path]);
    return dbError(error);
  }
  return { ok: "Uploaded." };
}

export async function finishUpload(albumId: string) {
  await requireRole(["admin", "editor"]);
  refresh(albumId);
}

export async function deletePhoto(albumId: string, photoId: string): Promise<AdminState> {
  await requireRole(["admin", "editor"]);
  const sb = await createClient();
  const { data } = await sb.from("photos").select("path").eq("id", photoId).single();
  const { error } = await sb.from("photos").delete().eq("id", photoId);
  if (error) return dbError(error);
  if (data?.path) await sb.storage.from("media").remove([data.path]);
  refresh(albumId);
  return { ok: "Deleted." };
}

export async function deleteAlbum(albumId: string): Promise<AdminState> {
  await requireRole(["admin", "editor"]);
  const sb = await createClient();
  const { data: photos } = await sb.from("photos").select("path").eq("album_id", albumId);
  const { error } = await sb.from("albums").delete().eq("id", albumId);
  if (error) return dbError(error);
  const paths = (photos ?? []).map((p) => p.path);
  if (paths.length) await sb.storage.from("media").remove(paths);
  refresh();
  redirect("/admin/gallery?deleted=1");
}

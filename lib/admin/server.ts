import "server-only";
import { revalidatePath } from "next/cache";
import type { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { EXT, sniffFileType } from "@/lib/files";
import { fieldErrors } from "@/lib/validation/registration";
import type { AdminState } from "./state";

/** FormData -> plain object of its text fields (files are skipped). */
export function formObject(fd: FormData) {
  const out: Record<string, string> = {};
  for (const [k, v] of fd.entries()) if (typeof v === "string") out[k] = v;
  return out;
}

export function invalid(error: z.ZodError): AdminState {
  return { error: "Check the highlighted fields.", fields: fieldErrors(error) };
}

/** Postgres error -> something a volunteer can act on. */
export function dbError(e: { code?: string; message?: string } | null, what = "this"): AdminState {
  if (e?.code === "23505") return { error: `That web address (slug) is already used by another ${what}. Pick a different one.`, fields: { slug: "Already in use" } };
  if (e?.code === "42501") return { error: "Your role can't do that." };
  return { error: "Couldn't save. Try again." };
}

const MAX_IMAGE = 5 * 1024 * 1024;

/**
 * Upload `${field}_file` (if any) to the public media bucket and return its URL.
 * Returns undefined when no file was chosen, or an AdminState error.
 */
export async function uploadImage(fd: FormData, field: string, folder: string): Promise<string | undefined | AdminState> {
  const file = fd.get(`${field}_file`);
  if (!(file instanceof File) || file.size === 0) return undefined;
  if (file.size > MAX_IMAGE) return { error: "That image is over 5 MB.", fields: { [field]: "Image is over 5 MB" } };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffFileType(bytes);
  if (!type || type === "application/pdf") return { error: "Use a JPG, PNG or WebP image.", fields: { [field]: "Use a JPG, PNG or WebP" } };
  const sb = await createClient(); // RLS: editors and admins may write to the media bucket
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${EXT[type]}`;
  const up = await sb.storage.from("media").upload(path, bytes, { contentType: type, cacheControl: "31536000" });
  if (up.error) return { error: "Image upload failed. Try again." };
  return sb.storage.from("media").getPublicUrl(path).data.publicUrl;
}

/** Public pages are cached for 60 s; refresh them now after a content change. */
export function refreshPublic() {
  revalidatePath("/", "layout");
}

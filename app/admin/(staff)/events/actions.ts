"use server";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dbError, formObject, invalid, refreshPublic, uploadImage } from "@/lib/admin/server";
import type { AdminState } from "@/lib/admin/state";
import { eventSchema } from "@/lib/validation/admin";

export async function saveEvent(id: string | null, _: AdminState, fd: FormData): Promise<AdminState> {
  await requireRole(["admin"]);
  const parsed = eventSchema.safeParse(formObject(fd));
  if (!parsed.success) return invalid(parsed.error);
  const img = await uploadImage(fd, "cover_image", "events");
  if (typeof img === "object") return img;
  const row = { ...parsed.data, ...(img ? { cover_image: img } : {}), updated_at: new Date().toISOString() };

  const sb = await createClient();
  if (id) {
    const { error } = await sb.from("events").update(row).eq("id", id);
    if (error) return dbError(error, "event");
    refreshPublic();
    return { ok: "Saved." };
  }
  const { data, error } = await sb.from("events").insert(row).select("id").single();
  if (error) return dbError(error, "event");
  refreshPublic();
  redirect(`/admin/events/${data.id}?created=1`);
}

export async function setPublished(id: string, published: boolean): Promise<AdminState> {
  await requireRole(["admin"]);
  const sb = await createClient();
  const { error } = await sb.from("events").update({ published, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) return dbError(error);
  refreshPublic();
  redirect(`/admin/events/${id}`);
}

/** Copy an event's details (not its registrations or programme) as an unpublished draft. */
export async function duplicateEvent(id: string): Promise<AdminState> {
  await requireRole(["admin"]);
  const sb = await createClient();
  const { data: ev } = await sb.from("events").select("*").eq("id", id).single();
  if (!ev) return { error: "Event not found." };
  const { id: _id, created_at: _c, updated_at: _u, ref_counter: _r, ...rest } = ev;
  for (let n = 1; n < 20; n++) {
    const slug = `${ev.slug}-copy${n > 1 ? `-${n}` : ""}`.slice(0, 80);
    const { data, error } = await sb
      .from("events")
      .insert({ ...rest, slug, name: `${ev.name} (copy)`, published: false, status_override: null })
      .select("id")
      .single();
    if (!error) redirect(`/admin/events/${data.id}?created=1`);
    if (error.code !== "23505") return dbError(error);
  }
  return { error: "Couldn't find a free web address for the copy." };
}

export async function deleteEvent(id: string): Promise<AdminState> {
  await requireRole(["admin"]);
  const sb = await createClient();
  const { count } = await sb.from("registrations").select("id", { count: "exact", head: true }).eq("event_id", id);
  if (count) return { error: `This event has ${count} registration(s). Set its status to Cancelled instead of deleting it.` };
  const { error } = await sb.from("events").delete().eq("id", id);
  if (error) return dbError(error);
  refreshPublic();
  redirect("/admin/events?deleted=1");
}

"use server";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { formObject, invalid } from "@/lib/admin/server";
import type { AdminState } from "@/lib/admin/state";
import { announcement } from "@/lib/email/templates";
import { sendEmail } from "@/lib/email/send";
import { site } from "@/lib/site";
import { createAdminClient } from "@/lib/supabase/admin";
import { broadcastSchema } from "@/lib/validation/interaction";
import { AUDIENCE_STATUSES } from "./audience";

export async function sendBroadcast(_: AdminState, fd: FormData): Promise<AdminState> {
  const staff = await requireRole(["admin"]);
  const parsed = broadcastSchema.safeParse(formObject(fd));
  if (!parsed.success) return invalid(parsed.error);
  const { event_id, audience, subject, message, link } = parsed.data;
  const sb = createAdminClient(); // role checked above; email_broadcasts has no insert policy

  const { data: ok } = await sb.rpc("hit_rate_limit", { p_key: `broadcast:${staff.id}`, p_max: 5, p_window: "1 hour" });
  if (ok === false) return { error: "That's 5 group emails this hour. Wait a bit before sending another." };

  const { data: ev } = await sb.from("events").select("id, name, slug").eq("id", event_id).single();
  if (!ev) return { error: "Event not found." };
  const { data: regs } = await sb
    .from("registrations")
    .select("id, email")
    .eq("event_id", event_id)
    .in("status", AUDIENCE_STATUSES[audience])
    .is("anonymised_at", null)
    .not("email", "is", null);
  // One email per address (siblings often share a parent's email).
  const seen = new Set<string>();
  const list = (regs ?? []).filter((r) => r.email && !seen.has(r.email.toLowerCase()) && seen.add(r.email.toLowerCase()));
  if (!list.length) return { error: "Nobody in that group has an email address." };

  const href = link ? (link.startsWith("/") ? `${site.url}${link}` : link) : `${site.url}/events/${ev.slug}`;
  const content = announcement(ev, subject, message, href);
  let failed = 0;
  for (const r of list) {
    const res = await sendEmail(r.email!, content, { template: "broadcast", registrationId: r.id, eventId: ev.id });
    if (res.status === "failed") failed++;
  }
  await sb.from("email_broadcasts").insert({ event_id, sent_by: staff.id, audience, subject, body: message, recipients: list.length - failed });
  revalidatePath("/admin/registrations/email");
  revalidatePath("/admin/emails");
  return failed
    ? { error: `Sent to ${list.length - failed}; ${failed} failed. See Emails for details.` }
    : { ok: `Done: ${list.length} email${list.length === 1 ? "" : "s"} ${process.env.RESEND_API_KEY ? "sent" : "logged (sending isn't switched on yet)"}.` };
}

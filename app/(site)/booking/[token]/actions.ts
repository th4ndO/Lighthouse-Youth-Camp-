"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getBookingByToken } from "@/lib/data/bookings";
import { EXT, sniffFileType } from "@/lib/files";
import { offerFreedSpots, sendConsentRequest } from "@/lib/booking-ops";
import { createAdminClient } from "@/lib/supabase/admin";

export type ActionState = { ok?: string; error?: string };

const MAX_POP = 4 * 1024 * 1024;
export async function uploadPop(token: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const b = await getBookingByToken(token);
  if (!b || b.status === "cancelled") return { error: "Booking not found." };
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a file first." };
  if (file.size > MAX_POP) return { error: "That file is over 4 MB. Try a screenshot or a smaller PDF." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffFileType(bytes);
  if (!type || type === "image/webp") return { error: "Please upload a PDF, JPG or PNG." };

  const sb = createAdminClient();
  const sbRate = await sb.rpc("hit_rate_limit", { p_key: `pop:${b.id}`, p_max: 10, p_window: "1 day" });
  if (sbRate.data === false) return { error: "Too many uploads today. Please contact us." };
  const path = `${b.id}/${Date.now()}.${EXT[type]}`;
  const up = await sb.storage.from("proof-of-payment").upload(path, bytes, { contentType: type, upsert: false });
  if (up.error) return { error: "Upload failed. Please try again." };
  await sb.from("registrations").update({ pop_file: path }).eq("id", b.id);
  revalidatePath(`/booking/${token}`);
  return { ok: "Thanks! We'll check it and mark your booking as paid." };
}

const editSchema = z.object({
  phone: z.string().trim().transform((v) => v.replace(/[\s()-]/g, "")).refine((v) => /^\+?\d{9,15}$/.test(v), "Check the phone number"),
  email: z.string().trim().toLowerCase().email("Check the email"),
  cell_group: z.string().trim().max(80),
  tshirt_size: z.enum(["XS", "S", "M", "L", "XL", "XXL", "XXXL"]),
  emergency_name: z.string().trim().min(1).max(80),
  emergency_relation: z.string().trim().min(1).max(40),
  emergency_phone: z.string().trim().transform((v) => v.replace(/[\s()-]/g, "")).refine((v) => /^\+?\d{9,15}$/.test(v), "Check the emergency number"),
});

export async function updateDetails(token: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const b = await getBookingByToken(token);
  if (!b || b.status === "cancelled") return { error: "Booking not found." };
  const parsed = editSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check your details." };
  const { error } = await createAdminClient().from("registrations").update(parsed.data).eq("id", b.id);
  if (error) return { error: "Couldn't save. Try again." };
  revalidatePath(`/booking/${token}`);
  return { ok: "Saved." };
}

export async function acceptOffer(token: string): Promise<ActionState> {
  const b = await getBookingByToken(token);
  if (!b || !b.waitlist_offer_expires_at) return { error: "There's no offer to accept." };
  if (Date.parse(b.waitlist_offer_expires_at) < Date.now()) return { error: "Sorry, this offer has expired." };
  await createAdminClient().from("registrations").update({ waitlist_offer_expires_at: null }).eq("id", b.id);
  revalidatePath(`/booking/${token}`);
  return { ok: "Your spot is taken. See you at camp!" };
}

export async function cancelBooking(token: string, _: ActionState, formData: FormData): Promise<ActionState> {
  if (formData.get("confirm") !== "yes") return { error: "Tick the box to confirm." };
  const b = await getBookingByToken(token);
  if (!b || b.status === "cancelled") return { error: "Booking not found." };
  if (Date.parse(b.event.starts_at) < Date.now()) return { error: "The event has started. Please speak to a leader." };
  const sb = createAdminClient();
  await sb.from("registrations").update({ status: "cancelled", cancelled_at: new Date().toISOString(), waitlist_offer_expires_at: null }).eq("id", b.id);
  await offerFreedSpots(b.event.id);
  revalidatePath(`/booking/${token}`);
  return { ok: "Your booking is cancelled." };
}

export async function resendConsent(token: string): Promise<ActionState> {
  const b = await getBookingByToken(token);
  if (!b || !b.is_minor || !b.consent || b.consent.confirmed_at) return { error: "Nothing to resend." };
  const rate = await createAdminClient().rpc("hit_rate_limit", { p_key: `consent-resend:${b.id}`, p_max: 3, p_window: "1 day" });
  if (rate.data === false) return { error: "We've already resent it a few times today." };
  await sendConsentRequest(b.id);
  return { ok: `Sent again to ${b.consent.guardian_email}.` };
}


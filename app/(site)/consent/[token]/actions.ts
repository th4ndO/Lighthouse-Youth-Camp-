"use server";
import { revalidatePath } from "next/cache";
import { getConsentByToken } from "@/lib/data/bookings";
import { guardianConfirmed } from "@/lib/email/templates";
import { sendEmail } from "@/lib/email/send";
import { clientIp } from "@/lib/request";
import { createAdminClient } from "@/lib/supabase/admin";

export type ConsentState = { ok?: string; error?: string };

export async function confirmConsent(token: string, _: ConsentState, formData: FormData): Promise<ConsentState> {
  const c = await getConsentByToken(token);
  if (!c) return { error: "This link isn't valid any more." };
  const yes = (k: string) => formData.get(k) === "on";
  if (!yes("consent_attend") || !yes("consent_medical") || !yes("consent_conduct")) {
    return { error: "Attending, emergency treatment and the code of conduct are all needed for your child to attend." };
  }
  const media = formData.get("consent_media");
  if (media !== "yes" && media !== "no") return { error: "Please choose yes or no for photos." };

  const sb = createAdminClient();
  const firstTime = !c.confirmed_at;
  const { error } = await sb
    .from("guardian_consents")
    .update({
      consent_attend: true, consent_medical: true, consent_conduct: true, consent_media: media === "yes",
      confirmed_at: c.confirmed_at ?? new Date().toISOString(),
      ip: (await clientIp()).replace("unknown", "") || null,
    })
    .eq("id", c.id);
  if (error) return { error: "Couldn't save. Please try again." };

  if (firstTime) {
    const { data: g } = await sb.from("guardian_consents").select("guardian_email, registration:registrations(event_id, event:events(name, starts_at, ends_at, venue_name, price_cents, deposit_cents))").eq("id", c.id).single();
    const reg = g?.registration as unknown as { event_id: string; event: Parameters<typeof guardianConfirmed>[0] };
    if (g) await sendEmail(g.guardian_email, guardianConfirmed(reg.event, c.registration, c.guardian_name), { template: "guardian_confirmed", registrationId: c.registration_id, eventId: reg.event_id });
  }
  revalidatePath(`/consent/${token}`);
  return { ok: firstTime ? "Thank you! Consent is confirmed." : "Saved your changes." };
}

"use server";
import { headers } from "next/headers";
import { getEvent, usingSampleData } from "@/lib/data/public";
import { guardianConsentRequest, registrationReceived } from "@/lib/email/templates";
import { sendEmail } from "@/lib/email/send";
import { canRegister, getRegState, needsGuardianConsent } from "@/lib/events/status";
import { clientIp } from "@/lib/request";
import { site } from "@/lib/site";
import { createAdminClient } from "@/lib/supabase/admin";
import { hashToken, newToken } from "@/lib/tokens";
import { verifyTurnstile } from "@/lib/turnstile";
import { fieldErrors, registrationSchema } from "@/lib/validation/registration";

export type RegisterResult =
  | { ok: true; bookingUrl: string; preview?: false }
  | { ok: true; preview: true }
  | { ok: false; error: string; fields?: Record<string, string> };

const FRIENDLY: Record<string, string> = {
  ALREADY_REGISTERED: "You're already registered for this event. Check your email for your booking link.",
  REGISTRATION_CLOSED: "Sorry, registration for this event has closed.",
  REGISTRATION_NOT_OPEN: "Registration for this event isn't open yet.",
  GUARDIAN_REQUIRED: "Because you're under 18, we need your parent or guardian's details.",
  EVENT_NOT_FOUND: "We couldn't find this event.",
};

export async function submitRegistration(input: unknown): Promise<RegisterResult> {
  const parsed = registrationSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Please check the highlighted fields.", fields: fieldErrors(parsed.error) };
  const data = parsed.data;

  const event = await getEvent(data.event_slug);
  if (!event) return { ok: false, error: FRIENDLY.EVENT_NOT_FOUND };
  if (!canRegister(getRegState(event, event.spotsTaken))) return { ok: false, error: FRIENDLY.REGISTRATION_CLOSED };

  const minor = needsGuardianConsent(data.camper.dob, event.starts_at);
  if (minor && !data.guardian) return { ok: false, error: FRIENDLY.GUARDIAN_REQUIRED };

  // Preview without a database: everything validated, nothing stored.
  if (usingSampleData) return { ok: true, preview: true };

  const ip = await clientIp();
  if (!(await verifyTurnstile(data.turnstile_token, ip))) {
    return { ok: false, error: "We couldn't check that you're human. Please try again." };
  }
  const sb = createAdminClient();
  const [byIp, byEmail] = await Promise.all([
    sb.rpc("hit_rate_limit", { p_key: `register:ip:${ip}`, p_max: 10, p_window: "1 hour" }),
    sb.rpc("hit_rate_limit", { p_key: `register:email:${data.camper.email}`, p_max: 5, p_window: "1 hour" }),
  ]);
  if (byIp.data === false || byEmail.data === false) {
    return { ok: false, error: "Too many registrations from here. Please wait a while and try again." };
  }

  const bookingToken = newToken();
  const consentToken = minor ? newToken() : null;
  const c = data.camper;
  const { data: rows, error } = await sb.rpc("register_for_event", {
    p: {
      event_id: event.id,
      first_name: c.first_name,
      last_name: c.last_name,
      dob: c.dob,
      gender: c.gender,
      phone: c.phone,
      email: c.email,
      home_church: c.church_choice === "lcc" ? site.church : c.home_church || "Visitor",
      cell_group: c.cell_group,
      tshirt_size: c.tshirt_size,
      ...data.emergency,
      magic_token_hash: hashToken(bookingToken),
      health: data.health,
      guardian: minor && data.guardian ? { ...data.guardian, token_hash: hashToken(consentToken!) } : null,
    },
  });
  if (error) {
    const code = Object.keys(FRIENDLY).find((k) => error.message.includes(k));
    if (!code) console.error("register_for_event failed", error.message);
    return { ok: false, error: code ? FRIENDLY[code] : "Something went wrong. Please try again in a minute." };
  }
  const row = (rows as { registration_id: string; reference: string; status: string }[])[0];

  const origin = (await headers()).get("origin") ?? site.url;
  const bookingUrl = `${origin}/booking/${bookingToken}`;
  const reg = { first_name: c.first_name, reference: row.reference, status: row.status };
  const meta = { registrationId: row.registration_id, eventId: event.id };
  await Promise.all([
    sendEmail(c.email, registrationReceived(event, reg, bookingUrl, minor), { template: "registration_received", ...meta }),
    minor && data.guardian && consentToken && row.status !== "waitlist"
      ? sendEmail(
          data.guardian.email,
          guardianConsentRequest(event, c, data.guardian.name, `${origin}/consent/${consentToken}`),
          { template: "guardian_consent_request", ...meta },
        )
      : null,
  ]);
  return { ok: true, bookingUrl: `/booking/${bookingToken}?new=1` };
}

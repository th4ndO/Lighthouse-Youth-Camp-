import "server-only";
import type { EmailContent } from "./templates";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Every email is stored in email_outbox. It is only actually sent when
 * RESEND_API_KEY and EMAIL_FROM are set; otherwise it is logged, so nothing
 * reaches real people by accident while the site is being set up.
 */
export async function sendEmail(
  to: string,
  content: EmailContent,
  meta: { template: string; registrationId?: string; eventId?: string },
) {
  const { renderToStaticMarkup } = await import("react-dom/server");
  const html = "<!DOCTYPE html>" + renderToStaticMarkup(content.body);
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  let status: "logged" | "sent" | "failed" = "logged";
  let providerId: string | null = null;
  let error: string | null = null;

  if (key && from) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from, to: [to], subject: content.subject, html }),
      });
      const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
      if (res.ok) {
        status = "sent";
        providerId = body.id ?? null;
      } else {
        status = "failed";
        error = body.message ?? `HTTP ${res.status}`;
      }
    } catch (e) {
      status = "failed";
      error = e instanceof Error ? e.message : String(e);
    }
  } else {
    console.info(`[email:logged] ${meta.template} -> ${to.replace(/(.).+(@.+)/, "$1***$2")}: ${content.subject}`);
  }

  await createAdminClient().from("email_outbox").insert({
    to_email: to,
    template: meta.template,
    subject: content.subject,
    // Once delivered, don't keep working private links in the database. In log-only
    // mode they stay, so an admin can pass the email on by hand.
    html: status === "sent" ? redactLinks(html) : html,
    status,
    provider_id: providerId,
    error,
    registration_id: meta.registrationId ?? null,
    event_id: meta.eventId ?? null,
  });
  return { status, error };
}

/** Replace private booking/consent tokens in an email with a placeholder. */
export function redactLinks(html: string) {
  return html.replace(/\/(booking|consent)\/[A-Za-z0-9_-]{43}/g, "/$1/[private-link-removed]");
}

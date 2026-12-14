import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { site } from "@/lib/site";
import { hashToken, newToken } from "@/lib/tokens";

/**
 * A fresh private link to someone's booking page, for an email. Earlier links keep
 * working (each email gets its own token; only the hash is stored).
 */
export async function mintBookingLink(registrationId: string, purpose: string) {
  const token = newToken();
  const { error } = await createAdminClient()
    .from("booking_tokens")
    .insert({ registration_id: registrationId, token_hash: hashToken(token), purpose });
  if (error) throw new Error(`Couldn't create booking link: ${error.message}`);
  return `${site.url}/booking/${token}`;
}

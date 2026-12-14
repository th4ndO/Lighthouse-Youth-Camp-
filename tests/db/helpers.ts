import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * DB integration tests run against a local Supabase (see supabase/README.md,
 * "Local testing"). They are skipped unless TEST_SUPABASE_URL is set.
 */
export const url = process.env.TEST_SUPABASE_URL ?? "";
export const anonKey = process.env.TEST_SUPABASE_ANON_KEY ?? "";
export const serviceKey = process.env.TEST_SUPABASE_SERVICE_KEY ?? "";
export const enabled = Boolean(url && anonKey && serviceKey);

export const service = (): SupabaseClient =>
  createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
export const anon = (): SupabaseClient => createClient(url, anonKey, { auth: { persistSession: false } });

let n = 0;
/** A published event whose registration is open now. */
export async function makeEvent(overrides: Record<string, unknown> = {}) {
  const sb = service();
  const slug = `test-${Date.now()}-${n++}`;
  const start = new Date(Date.now() + 30 * 86_400_000);
  const { data, error } = await sb
    .from("events")
    .insert({
      slug, name: `TEST ${slug}`, type: "camp", starts_at: start.toISOString(),
      ends_at: new Date(start.getTime() + 2 * 86_400_000).toISOString(),
      price_cents: 50000, capacity: 2, published: true, ref_prefix: "TST",
      reg_opens_at: new Date(Date.now() - 86_400_000).toISOString(), ...overrides,
    })
    .select()
    .single();
  if (error) throw error;
  return data as { id: string; slug: string; starts_at: string };
}

export function person(event: { id: string; starts_at: string }, age: number, extra: Record<string, unknown> = {}) {
  const start = new Date(event.starts_at);
  const dob = new Date(Date.UTC(start.getUTCFullYear() - age, start.getUTCMonth(), start.getUTCDate() - 10));
  return {
    event_id: event.id,
    first_name: `T${n++}`,
    last_name: "Tester",
    dob: dob.toISOString().slice(0, 10),
    gender: "female",
    phone: "000",
    email: `t${n}@example.test`,
    emergency_name: "E",
    emergency_relation: "Mother",
    emergency_phone: "000",
    magic_token_hash: `hash-${Date.now()}-${n}`,
    ...extra,
  };
}

export const guardian = (extra: Record<string, unknown> = {}) => ({
  name: "G", phone: "000", email: "g@example.test", consent_attend: true, consent_medical: true,
  consent_media: false, consent_conduct: true, token_hash: `g-${Date.now()}-${n++}`, ...extra,
});

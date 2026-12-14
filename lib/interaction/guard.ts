import "server-only";
import { cookies } from "next/headers";
import { createHash, randomBytes } from "node:crypto";
import { clientIp } from "@/lib/request";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Rate limit for public, anonymous submissions (questions, prayer requests, votes...).
 * The IP is only used as a rate-limit key and is never stored with the submission.
 */
export async function allowSubmit(kind: string, perHour: number) {
  const ip = await clientIp();
  const { data } = await createAdminClient().rpc("hit_rate_limit", {
    p_key: `${kind}:ip:${createHash("sha256").update(ip).digest("hex").slice(0, 32)}`,
    p_max: perHour,
    p_window: "1 hour",
  });
  return data !== false;
}

/** Hidden "website" field: people never fill it in, simple bots do. */
export function isBot(fd: FormData) {
  return Boolean(String(fd.get("website") ?? "").trim());
}

const VOTER_COOKIE = "lyc_voter";

/** One vote per phone per poll: a random cookie, stored only as a hash. */
export async function voterHash() {
  const jar = await cookies();
  let id = jar.get(VOTER_COOKIE)?.value;
  if (!id || !/^[A-Za-z0-9_-]{22}$/.test(id)) {
    id = randomBytes(16).toString("base64url");
    jar.set(VOTER_COOKIE, id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 365, path: "/" });
  }
  return createHash("sha256").update(`poll:${id}`).digest("hex");
}

export async function existingVoterHash() {
  const id = (await cookies()).get(VOTER_COOKIE)?.value;
  return id ? createHash("sha256").update(`poll:${id}`).digest("hex") : null;
}

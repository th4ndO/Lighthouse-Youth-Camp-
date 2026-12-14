import { db } from "./helpers";

/** Repeated local runs would otherwise trip the per-IP rate limits. */
export default async function globalSetup() {
  await db().from("rate_limits").delete().neq("key", "");
}

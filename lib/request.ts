import "server-only";
import { headers } from "next/headers";

/** Client IP as seen by Vercel's proxy (first hop of x-forwarded-for). */
export async function clientIp() {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "unknown").trim();
}

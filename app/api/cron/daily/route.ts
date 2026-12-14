import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { runDaily } from "@/lib/cron";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Vercel Cron calls this once a day with "Authorization: Bearer <CRON_SECRET>". */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const got = Buffer.from(req.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  if (!secret || got.length !== want.length || !timingSafeEqual(got, want)) return new NextResponse("Unauthorized", { status: 401 });
  if (!isSupabaseConfigured) return NextResponse.json({ skipped: "Supabase not connected" });
  const report = await runDaily();
  console.info("[cron:daily]", JSON.stringify(report));
  return NextResponse.json(report);
}

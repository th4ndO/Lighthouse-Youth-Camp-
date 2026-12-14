import { NextResponse } from "next/server";
import { existingVoterHash } from "@/lib/interaction/guard";
import { getLiveState } from "@/lib/interaction/live";

export const dynamic = "force-dynamic";

/** Approved questions and open/closed polls for a session. Polled by the live page and the projector screen. */
export async function GET(req: Request, { params }: { params: Promise<{ session: string }> }) {
  const { session } = await params;
  const forScreen = new URL(req.url).searchParams.get("screen") === "1";
  const state = await getLiveState(session, forScreen ? null : await existingVoterHash(), { forScreen });
  return NextResponse.json(state, { headers: { "Cache-Control": "no-store" } });
}

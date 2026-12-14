import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLiveSession, getLiveState } from "@/lib/interaction/live";
import { site } from "@/lib/site";
import { qrSvg } from "@/lib/qr";
import { ScreenClient } from "./screen-client";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Screen", robots: { index: false } };

/** Projector view: open this on the hall laptop. Refreshes every 5 seconds. */
export default async function ScreenPage({ params }: { params: Promise<{ session: string }> }) {
  const { session: id } = await params;
  const session = await getLiveSession(id);
  if (!session) notFound();
  const url = `${site.url}/live/${session.id}`;
  const [initial, qr] = await Promise.all([getLiveState(id, null, { forScreen: true }), qrSvg(url)]);
  return <ScreenClient sessionId={session.id} title={session.title} speaker={session.speaker?.name ?? null} joinUrl={url} qr={qr} initial={initial} />;
}

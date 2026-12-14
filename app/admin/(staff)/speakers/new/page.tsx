import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { SpeakerForm } from "../speaker-form";
import { saveSpeaker } from "../actions";

export const metadata = { title: "New speaker" };

export default async function NewSpeaker() {
  await requireRole(["admin", "editor"]);
  return (
    <div className="max-w-2xl">
      <Link href="/admin/speakers" className="font-semibold underline">← Speakers</Link>
      <h1 className="mt-2 mb-6 text-5xl">New speaker</h1>
      <SpeakerForm action={saveSpeaker.bind(null, null)} />
    </div>
  );
}

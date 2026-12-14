import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { EventForm } from "../event-form";
import { saveEvent } from "../actions";

export const metadata = { title: "New event" };

export default async function NewEvent() {
  await requireRole(["admin"]);
  return (
    <div className="max-w-3xl">
      <Link href="/admin/events" className="font-semibold underline">← Events</Link>
      <h1 className="mt-2 text-5xl">New event</h1>
      <p className="mt-2">It stays a draft until you tick Published.</p>
      <div className="mt-6">
        <EventForm action={saveEvent.bind(null, null)} event={{ type: "camp", ref_prefix: "LYC", price_cents: 0 }} />
      </div>
    </div>
  );
}

import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { pickEvent } from "@/lib/admin/events";
import { EventPicker } from "@/components/admin/event-picker";
import { CheckIn } from "./check-in";

export const metadata = { title: "Check-in" };

export default async function CheckInPage({ searchParams }: { searchParams: Promise<{ event?: string }> }) {
  await requireRole(["admin", "checkin"]);
  const sp = await searchParams;
  const sb = await createClient();
  const { events, event } = await pickEvent(sb, sp.event);
  if (!event) return <p className="card">No events yet.</p>;
  return (
    <div className="max-w-xl">
      <h1 className="text-5xl">Check-in</h1>
      <p className="mt-1 text-lg">{event.name}</p>
      {events.length > 1 && <div className="mt-3"><EventPicker events={events} current={event.id} action="/admin/check-in" /></div>}
      <p className="mt-3 text-sm">Point the camera at the QR code on their phone or printout. You&apos;ll see their name and ticket only.</p>
      <div className="mt-5"><CheckIn eventId={event.id} /></div>
    </div>
  );
}

import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { EventWithSpots } from "@/lib/data/public";
import { canRegister, getRegState } from "@/lib/events/status";
import { formatShortDate } from "@/lib/utils";

/** The big call to action, worded for each registration state. */
export function RegisterCta({ event, size = "lg", className }: { event: EventWithSpots; size?: "md" | "lg"; className?: string }) {
  const state = getRegState(event, event.spotsTaken);
  if (canRegister(state)) {
    return (
      <Button asChild size={size} className={className}>
        <Link href={`/events/${event.slug}/register`}>{state === "full" ? "Full: join the waitlist" : "Register now"}</Link>
      </Button>
    );
  }
  if (state === "live") {
    return (
      <Button asChild size={size} variant="secondary" className={className}>
        <Link href={`/events/${event.slug}/programme`}>See today&apos;s programme</Link>
      </Button>
    );
  }
  const text =
    state === "coming_soon" && event.reg_opens_at
      ? `Registration opens ${formatShortDate(event.reg_opens_at)}`
      : state === "coming_soon"
        ? "Registration opens soon"
        : state === "cancelled"
          ? "This event is cancelled"
          : "Registration is closed";
  return <p className={`rounded-full bg-cream-dark px-6 py-3 text-center text-lg font-semibold ${className ?? ""}`}>{text}</p>;
}

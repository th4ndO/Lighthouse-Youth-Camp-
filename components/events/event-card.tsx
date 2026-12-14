import Link from "next/link";
import { CalendarDays, MapPin } from "lucide-react";
import { YearTag } from "@/components/year-tag";
import { StatusBadge } from "./status-badge";
import type { EventWithSpots } from "@/lib/data/public";
import { EVENT_TYPE_LABELS } from "@/lib/data/types";
import { getRegState, spotsLeft } from "@/lib/events/status";
import { formatDateRange, formatYear } from "@/lib/format";

export function EventCard({ event, headingLevel = "h3" }: { event: EventWithSpots; headingLevel?: "h2" | "h3" }) {
  const state = getRegState(event, event.spotsTaken);
  const left = spotsLeft(event.capacity, event.spotsTaken);
  const H = headingLevel;
  const tagWord = event.year_tag?.split(" ")[0] ?? "Camp";
  return (
    <article className="card relative flex flex-col gap-3 transition-shadow hover:shadow-glow">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <YearTag year={formatYear(event.starts_at)} prefix={tagWord} size="sm" />
        <StatusBadge state={state} />
      </div>
      <H className="text-3xl">
        <Link href={`/events/${event.slug}`} className="after:absolute after:inset-0 after:rounded-card">
          {event.name}
        </Link>
      </H>
      {event.theme && <p className="font-semibold uppercase tracking-wider">{event.theme}</p>}
      <ul className="space-y-1 text-base">
        <li className="flex items-center gap-2">
          <CalendarDays aria-hidden className="size-5 shrink-0" /> {formatDateRange(event.starts_at, event.ends_at)}
        </li>
        {event.venue_name && (
          <li className="flex items-center gap-2">
            <MapPin aria-hidden className="size-5 shrink-0" /> {event.venue_name}
          </li>
        )}
      </ul>
      <p className="text-sm font-semibold">
        {EVENT_TYPE_LABELS[event.type]}
        {left !== null && (state === "open" || state === "closing_soon") && ` · ${left} spots left`}
      </p>
    </article>
  );
}

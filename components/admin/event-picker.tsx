import { formatShortDate } from "@/lib/utils";
import type { EventOption } from "@/lib/admin/events";

/** A plain GET form: works without JavaScript. */
export function EventPicker({ events, current, action, extra }: { events: EventOption[]; current?: string; action: string; extra?: Record<string, string> }) {
  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      <label className="block w-full min-w-0 sm:w-auto">
        <span className="block font-semibold">Event</span>
        <select name="event" defaultValue={current} className="mt-1.5 h-12 w-full max-w-full rounded-xl border-2 border-teal/25 bg-white px-3 sm:w-auto">
          {events.map((e) => (
            <option key={e.id} value={e.id}>{e.name} ({formatShortDate(e.starts_at)} {e.starts_at.slice(0, 4)})</option>
          ))}
        </select>
      </label>
      {extra && Object.entries(extra).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <button className="h-12 rounded-full border-2 border-teal px-4 font-semibold">Show</button>
    </form>
  );
}

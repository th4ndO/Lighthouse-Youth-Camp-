/** Feedback opens when an event starts and closes 60 days after it ends. */
export function feedbackOpen(ev: { starts_at: string; ends_at: string }, now = Date.now()) {
  return now >= Date.parse(ev.starts_at) && now <= Date.parse(ev.ends_at) + 60 * 86_400_000;
}

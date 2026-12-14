-- Public "spots left" needs a count of registrations, but registrations are
-- admin-only. This returns ONLY aggregate counts per published event, never
-- names or any row data, so it is safe for anonymous visitors.
create or replace function public.event_spots_taken(p_event_ids uuid[])
returns table (event_id uuid, taken int)
language sql stable security definer set search_path = public as $$
  select e.id, count(r.id)::int
    from public.events e
    left join public.registrations r
      on r.event_id = e.id and r.status in ('pending', 'confirmed')
   where e.id = any(p_event_ids) and e.published
   group by e.id
$$;
grant execute on function public.event_spots_taken(uuid[]) to anon, authenticated;

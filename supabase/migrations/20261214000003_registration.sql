-- Phase 3: registration, consent, payments, waitlist, email outbox, retention.
-- Public flows call these through server code with the service role, after
-- Zod validation, rate limiting and bot checks. None are callable by anon.

alter table public.registrations
  add column is_minor boolean not null default false,          -- under 18 on the event start date
  add column cancelled_at timestamptz,
  add column waitlist_offer_lapsed_at timestamptz,
  add column admin_notes text;

create index registrations_token_idx on public.registrations (magic_token_hash);

------------------------------------------------------------------------------
-- Rate limiting (fixed window, per key such as "register:<ip>")
------------------------------------------------------------------------------
create table public.rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  hits int not null default 0
);
alter table public.rate_limits enable row level security; -- no policies: service role only

create or replace function public.hit_rate_limit(p_key text, p_max int, p_window interval)
returns boolean -- true = allowed
language plpgsql security definer set search_path = public as $$
declare v_hits int;
begin
  insert into public.rate_limits as r (key, window_start, hits) values (p_key, now(), 1)
  on conflict (key) do update
    set hits = case when r.window_start < now() - p_window then 1 else r.hits + 1 end,
        window_start = case when r.window_start < now() - p_window then now() else r.window_start end
  returning hits into v_hits;
  return v_hits <= p_max;
end $$;
revoke execute on function public.hit_rate_limit from public, anon, authenticated;

------------------------------------------------------------------------------
-- Status rules
--   pending   = booked; waiting for payment and/or guardian consent
--   confirmed = paid (or deposit/waived) AND consent confirmed if a minor
--   waitlist  = event was full
--   cancelled
------------------------------------------------------------------------------
create or replace function public.refresh_registration_status(p_id uuid) returns text
language plpgsql security definer set search_path = public as $$
declare r record; v_consented boolean;
begin
  select * into r from public.registrations where id = p_id;
  if r is null or r.status not in ('pending', 'confirmed') then return r.status; end if;
  select coalesce(bool_and(confirmed_at is not null), false) into v_consented
    from public.guardian_consents where registration_id = p_id;
  if r.payment_status in ('deposit', 'paid', 'waived') and (not r.is_minor or v_consented) then
    update public.registrations set status = 'confirmed', waitlist_offer_expires_at = null where id = p_id and status <> 'confirmed';
    return 'confirmed';
  else
    update public.registrations set status = 'pending' where id = p_id and status <> 'pending';
    return 'pending';
  end if;
end $$;
revoke execute on function public.refresh_registration_status from public, anon;

-- Keep status right whenever payment changes (admin marks paid) or consent is confirmed.
create or replace function public.trg_registration_payment() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.payment_status is distinct from old.payment_status then
    perform public.refresh_registration_status(new.id);
  end if;
  return null;
end $$;
create trigger registrations_payment_status after update of payment_status on public.registrations
  for each row execute function public.trg_registration_payment();

create or replace function public.trg_consent_confirmed() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.confirmed_at is not null and old.confirmed_at is null then
    perform public.refresh_registration_status(new.registration_id);
  end if;
  return null;
end $$;
create trigger guardian_consents_confirmed after update of confirmed_at on public.guardian_consents
  for each row execute function public.trg_consent_confirmed();

------------------------------------------------------------------------------
-- Register (atomic: locks the event row so capacity can't be oversold)
------------------------------------------------------------------------------
create or replace function public.register_for_event(p jsonb)
returns table (registration_id uuid, reference text, status text)
language plpgsql security definer set search_path = public as $$
declare
  e public.events%rowtype;
  v_now timestamptz := now();
  v_taken int;
  v_status text;
  v_ref text;
  v_id uuid;
  v_minor boolean;
  v_dob date := (p->>'dob')::date;
  h jsonb := p->'health';
  g jsonb := p->'guardian';
begin
  select * into e from public.events where id = (p->>'event_id')::uuid for update;
  if e.id is null or not e.published then raise exception 'EVENT_NOT_FOUND'; end if;
  if e.status_override is not null then raise exception 'REGISTRATION_CLOSED'; end if;
  if e.reg_opens_at is not null and v_now < e.reg_opens_at then raise exception 'REGISTRATION_NOT_OPEN'; end if;
  if v_now >= coalesce(e.reg_closes_at, e.starts_at) then raise exception 'REGISTRATION_CLOSED'; end if;

  -- Same person, same event, still active: don't double-book.
  if exists (
    select 1 from public.registrations r
     where r.event_id = e.id and r.status <> 'cancelled' and r.dob = v_dob
       and lower(r.first_name) = lower(p->>'first_name') and lower(r.last_name) = lower(p->>'last_name')
  ) then raise exception 'ALREADY_REGISTERED'; end if;

  v_minor := v_dob > (e.starts_at at time zone 'Africa/Johannesburg')::date - interval '18 years';
  if v_minor and (g is null or g = 'null'::jsonb) then raise exception 'GUARDIAN_REQUIRED'; end if;

  select count(*) into v_taken from public.registrations r where r.event_id = e.id and r.status in ('pending', 'confirmed');
  v_status := case when e.capacity is not null and v_taken >= e.capacity then 'waitlist' else 'pending' end;

  v_ref := public.next_registration_reference(e.id);

  insert into public.registrations (
    event_id, reference, status, first_name, last_name, dob, gender, phone, email, home_church, cell_group,
    tshirt_size, emergency_name, emergency_relation, emergency_phone, payment_status, magic_token_hash, is_minor)
  values (
    e.id, v_ref, v_status, p->>'first_name', p->>'last_name', v_dob, nullif(p->>'gender', ''), p->>'phone',
    nullif(p->>'email', ''), nullif(p->>'home_church', ''), nullif(p->>'cell_group', ''), nullif(p->>'tshirt_size', ''),
    p->>'emergency_name', p->>'emergency_relation', p->>'emergency_phone',
    case when e.price_cents = 0 then 'waived' else 'unpaid' end,
    p->>'magic_token_hash', v_minor)
  returning id into v_id;

  if h is not null and h <> 'null'::jsonb and exists (select 1 from jsonb_each_text(h) where coalesce(trim(value), '') <> '') then
    insert into public.registration_health (registration_id, allergies, dietary, medical, medication, notes)
    values (v_id, nullif(trim(h->>'allergies'), ''), nullif(trim(h->>'dietary'), ''), nullif(trim(h->>'medical'), ''),
            nullif(trim(h->>'medication'), ''), nullif(trim(h->>'notes'), ''));
  end if;

  if v_minor then
    insert into public.guardian_consents (registration_id, guardian_name, guardian_phone, guardian_email,
      consent_attend, consent_medical, consent_media, consent_conduct, token_hash)
    values (v_id, g->>'name', g->>'phone', g->>'email',
      coalesce((g->>'consent_attend')::boolean, false), coalesce((g->>'consent_medical')::boolean, false),
      coalesce((g->>'consent_media')::boolean, false), coalesce((g->>'consent_conduct')::boolean, false),
      g->>'token_hash');
  end if;

  if v_status = 'pending' then perform public.refresh_registration_status(v_id); end if;

  return query select r.id, r.reference, r.status from public.registrations r where r.id = v_id;
end $$;
revoke execute on function public.register_for_event from public, anon, authenticated;

------------------------------------------------------------------------------
-- Waitlist: offer free spots to the earliest waitlisted (24h to accept)
------------------------------------------------------------------------------
create or replace function public.offer_waitlist_spots(p_event_id uuid, p_hours int default 24)
returns setof uuid
language plpgsql security definer set search_path = public as $$
declare e public.events%rowtype; v_free int; v_id uuid;
begin
  -- Admins may call this from the dashboard; the service role from server code and cron.
  if auth.role() <> 'service_role' and not public.is_admin() then raise exception 'Not allowed'; end if;
  select * into e from public.events where id = p_event_id for update;
  if e.capacity is null then return; end if;
  select e.capacity - count(*) into v_free from public.registrations where event_id = p_event_id and status in ('pending', 'confirmed');
  for v_id in
    select id from public.registrations
     where event_id = p_event_id and status = 'waitlist' and waitlist_offer_lapsed_at is null
     order by created_at limit greatest(v_free, 0)
  loop
    update public.registrations
       set status = 'pending', waitlist_offer_expires_at = now() + make_interval(hours => p_hours)
     where id = v_id;
    return next v_id;
  end loop;
end $$;
revoke execute on function public.offer_waitlist_spots from public, anon;

-- Offers not accepted in time go back to the waitlist (marked lapsed) and free the spot.
create or replace function public.lapse_waitlist_offers() returns setof uuid
language sql security definer set search_path = public as $$
  update public.registrations
     set status = 'waitlist', waitlist_offer_expires_at = null, waitlist_offer_lapsed_at = now()
   where status = 'pending' and waitlist_offer_expires_at is not null and waitlist_offer_expires_at < now()
  returning id
$$;
revoke execute on function public.lapse_waitlist_offers from public, anon, authenticated;

------------------------------------------------------------------------------
-- Email outbox: every email, sent or (while no provider is set up) only logged
------------------------------------------------------------------------------
create table public.email_outbox (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid references public.registrations(id) on delete set null,
  event_id uuid references public.events(id) on delete set null,
  to_email citext not null,
  template text not null,
  subject text not null,
  html text,
  status text not null default 'logged' check (status in ('logged', 'sent', 'failed')),
  provider_id text,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger email_outbox_updated_at before update on public.email_outbox for each row execute function public.set_updated_at();
create index email_outbox_reg_idx on public.email_outbox (registration_id, template);
alter table public.email_outbox enable row level security;
create policy "admins read outbox" on public.email_outbox for select to authenticated using (public.is_admin());

------------------------------------------------------------------------------
-- Dashboard numbers (aggregates only)
------------------------------------------------------------------------------
create or replace function public.admin_event_stats(p_event_id uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v jsonb;
begin
  if not public.is_admin() then raise exception 'Not allowed'; end if;
  with r as (select * from public.registrations where event_id = p_event_id and status <> 'cancelled')
  select jsonb_build_object(
    'registered', (select count(*) from r where status in ('pending', 'confirmed')),
    'confirmed', (select count(*) from r where status = 'confirmed'),
    'pending', (select count(*) from r where status = 'pending'),
    'waitlist', (select count(*) from r where status = 'waitlist'),
    'paid', (select count(*) from r where payment_status = 'paid' and status <> 'waitlist'),
    'deposit', (select count(*) from r where payment_status = 'deposit' and status <> 'waitlist'),
    'unpaid', (select count(*) from r where payment_status = 'unpaid' and status <> 'waitlist'),
    'pop_to_check', (select count(*) from r where pop_file is not null and payment_status = 'unpaid'),
    'amount_paid_cents', (select coalesce(sum(amount_paid_cents), 0) from r),
    'minors', (select count(*) from r where is_minor and status <> 'waitlist'),
    'missing_consent', (select count(*) from r join public.guardian_consents g on g.registration_id = r.id
                         where r.is_minor and r.status <> 'waitlist' and g.confirmed_at is null),
    'checked_in', (select count(*) from r where checked_in_at is not null),
    'tshirts', (select coalesce(jsonb_object_agg(s, n), '{}'::jsonb) from
                 (select coalesce(tshirt_size, 'Not given') s, count(*) n from r where status <> 'waitlist' group by 1) t),
    'genders', (select coalesce(jsonb_object_agg(s, n), '{}'::jsonb) from
                 (select coalesce(gender, 'not_given') s, count(*) n from r where status <> 'waitlist' group by 1) t),
    'dietary', (select coalesce(jsonb_object_agg(s, n), '{}'::jsonb) from
                 (select initcap(lower(trim(h.dietary))) s, count(*) n from r join public.registration_health h on h.registration_id = r.id
                   where r.status <> 'waitlist' and coalesce(trim(h.dietary), '') <> '' group by 1) t),
    'allergies_count', (select count(*) from r join public.registration_health h on h.registration_id = r.id
                         where r.status <> 'waitlist' and coalesce(trim(h.allergies), '') <> '')
  ) into v;
  return v;
end $$;
revoke execute on function public.admin_event_stats from anon;

------------------------------------------------------------------------------
-- Retention (POPIA): health info 30 days after the event; anonymise old bookings
------------------------------------------------------------------------------
create or replace function public.run_retention(p_anonymise_after interval default interval '2 years')
returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_health int; v_anon int;
begin
  delete from public.registration_health h using public.registrations r, public.events e
   where h.registration_id = r.id and r.event_id = e.id and e.ends_at < now() - interval '30 days';
  get diagnostics v_health = row_count;

  update public.registrations r
     set first_name = 'Anonymised', last_name = left(r.reference, 12), dob = date_trunc('year', r.dob)::date,
         phone = null, email = null, cell_group = null, emergency_name = null, emergency_relation = null,
         emergency_phone = null, pop_file = null, magic_token_hash = null, admin_notes = null, anonymised_at = now()
    from public.events e
   where r.event_id = e.id and r.anonymised_at is null and e.ends_at < now() - p_anonymise_after;
  get diagnostics v_anon = row_count;

  update public.guardian_consents g
     set guardian_name = 'Anonymised', guardian_phone = '', guardian_email = 'anonymised@invalid', ip = null, token_hash = null
    from public.registrations r
   where g.registration_id = r.id and r.anonymised_at is not null and g.guardian_name <> 'Anonymised';

  delete from public.email_outbox where created_at < now() - p_anonymise_after;
  return jsonb_build_object('health_deleted', v_health, 'registrations_anonymised', v_anon);
end $$;
revoke execute on function public.run_retention from public, anon, authenticated;

-- References must be unique across ALL events (they're the EFT payment reference),
-- so skip numbers already used by another event with the same prefix and year.
create or replace function public.next_registration_reference(p_event_id uuid) returns text
language plpgsql security definer set search_path = public as $$
declare v_prefix text; v_year text; v_n int; v_ref text;
begin
  loop
    update public.events set ref_counter = ref_counter + 1 where id = p_event_id
    returning ref_prefix, to_char(starts_at at time zone 'Africa/Johannesburg', 'YY'), ref_counter
      into v_prefix, v_year, v_n;
    if v_n is null then raise exception 'Unknown event'; end if;
    v_ref := v_prefix || v_year || '-' || lpad(v_n::text, 4, '0');
    exit when not exists (select 1 from public.registrations where reference = v_ref);
  end loop;
  return v_ref;
end $$;
revoke execute on function public.next_registration_reference from public, anon, authenticated;

-- Event info that was a placeholder in Phase 2.
alter table public.events
  add column included text,          -- "Accommodation, all meals, T-shirt"
  add column departure_info text;    -- "Buses leave the church at 15:00 on Friday"

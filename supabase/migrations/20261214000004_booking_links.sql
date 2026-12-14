-- Phase 3b: extra booking links, per-person health view (logged), outbox redaction support.

------------------------------------------------------------------------------
-- Booking links. registrations.magic_token_hash is the link from the first email.
-- Later emails (payment received, waitlist offer, reminders, "lost my link") each get
-- their own token here, so older emails keep working. Only sha256 hashes are stored.
-- No RLS policies: only the server (service role) reads or writes this table.
------------------------------------------------------------------------------
create table public.booking_tokens (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null references public.registrations(id) on delete cascade,
  token_hash text not null unique,
  purpose text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index booking_tokens_reg_idx on public.booking_tokens (registration_id);
create trigger booking_tokens_updated_at before update on public.booking_tokens for each row execute function public.set_updated_at();
alter table public.booking_tokens enable row level security;

------------------------------------------------------------------------------
-- One person's health info, for admins, logged with a reason.
------------------------------------------------------------------------------
create or replace function public.admin_get_health_for(p_registration_id uuid, p_reason text)
returns table (allergies text, dietary text, medical text, medication text, notes text)
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Not allowed'; end if;
  if coalesce(trim(p_reason), '') = '' then raise exception 'REASON_REQUIRED'; end if;
  insert into public.health_access_log (user_id, registration_id, event_id, reason)
    select auth.uid(), r.id, r.event_id, p_reason from public.registrations r where r.id = p_registration_id;
  return query
    select h.allergies, h.dietary, h.medical, h.medication, h.notes
      from public.registration_health h where h.registration_id = p_registration_id;
end $$;
revoke execute on function public.admin_get_health_for from public, anon;
grant execute on function public.admin_get_health_for to authenticated;

-- The event-wide export also needs a reason now.
create or replace function public.admin_get_health(p_event_id uuid, p_reason text default null)
returns table (registration_id uuid, reference text, first_name text, last_name text,
               allergies text, dietary text, medical text, medication text, notes text)
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Not allowed'; end if;
  if coalesce(trim(p_reason), '') = '' then raise exception 'REASON_REQUIRED'; end if;
  insert into public.health_access_log (user_id, event_id, reason) values (auth.uid(), p_event_id, p_reason);
  return query
    select r.id, r.reference, r.first_name, r.last_name,
           h.allergies, h.dietary, h.medical, h.medication, h.notes
      from public.registrations r
      join public.registration_health h on h.registration_id = r.id
     where r.event_id = p_event_id and r.status <> 'cancelled'
     order by r.last_name, r.first_name;
end $$;
revoke execute on function public.admin_get_health from public, anon;

-- Retention also removes extra booking links of anonymised bookings.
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
  delete from public.booking_tokens t using public.registrations r
   where t.registration_id = r.id and r.anonymised_at is not null;
  return jsonb_build_object('health_deleted', v_health, 'registrations_anonymised', v_anon);
end $$;
revoke execute on function public.run_retention from public, anon, authenticated;

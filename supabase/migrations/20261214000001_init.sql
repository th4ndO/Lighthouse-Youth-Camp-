-- Lighthouse Youth Camp: initial schema (Phase 1, MVP tables).
-- RLS is enabled on EVERY table. Public writes (registrations, consents) go
-- through server code using the service role after Zod validation, never
-- straight from the browser, so those tables have no anon policies at all.

create extension if not exists pgcrypto;
create extension if not exists citext;

------------------------------------------------------------------------------
-- Helpers
------------------------------------------------------------------------------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

------------------------------------------------------------------------------
-- Staff profiles and roles
------------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  email citext,
  name text,
  role text check (role in ('admin', 'editor', 'checkin')), -- null = no staff access
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Role lookups used by RLS. SECURITY DEFINER so they can read profiles
-- without recursing through profiles' own RLS.
create or replace function public.staff_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.profiles where user_id = auth.uid()
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.staff_role() = 'admin', false)
$$;

create or replace function public.is_editor() returns boolean -- editor OR admin
language sql stable security definer set search_path = public as $$
  select coalesce(public.staff_role() in ('admin', 'editor'), false)
$$;

create or replace function public.is_checkin() returns boolean -- check-in OR admin
language sql stable security definer set search_path = public as $$
  select coalesce(public.staff_role() in ('admin', 'checkin'), false)
$$;

-- (anon may call these: they simply return null/false for signed-out visitors, which public policies rely on.)

-- Every new auth user gets a profile with NO role. An admin grants one.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (user_id, email, name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'name', null))
  on conflict (user_id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Stop anyone (including admins via the API) from changing their own role.
create or replace function public.prevent_self_role_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role and old.user_id = auth.uid() then
    raise exception 'You cannot change your own role';
  end if;
  return new;
end $$;

create trigger profiles_no_self_role before update on public.profiles
  for each row execute function public.prevent_self_role_change();

------------------------------------------------------------------------------
-- Events, days, sessions, speakers
------------------------------------------------------------------------------
create table public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  type text not null check (type in ('camp', 'conference', 'day_event', 'weekend_retreat')),
  theme text,
  year_tag text,                       -- e.g. "CAMP 2027"
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  venue_name text,
  venue_address text,
  map_url text,
  age_min int,
  age_max int,
  capacity int check (capacity is null or capacity >= 0),
  price_cents int not null default 0 check (price_cents >= 0),
  deposit_cents int check (deposit_cents is null or deposit_cents >= 0),
  allow_pay_at_gate boolean not null default false,
  reg_opens_at timestamptz,
  reg_closes_at timestamptz,
  -- Manual override; the displayed state (coming soon/open/closing soon/full/closed/live/past)
  -- is computed from dates + capacity in app code unless this is set.
  status_override text check (status_override in ('closed', 'cancelled')),
  ref_prefix text not null default 'LYC' check (ref_prefix ~ '^[A-Z0-9]{2,8}$'), -- booking refs like LYC27-0042
  ref_counter int not null default 0,
  cover_image text,
  what_to_bring jsonb not null default '[]'::jsonb,
  faqs jsonb not null default '[]'::jsonb,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at >= starts_at),
  check (age_min is null or age_max is null or age_max >= age_min)
);

create table public.event_days (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  date date not null,
  label text not null,                 -- "Day 1 · Friday"
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (event_id, date)
);

create table public.speakers (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  title text,
  church text,
  bio text,
  photo text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  day_id uuid references public.event_days(id) on delete set null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  title text not null,
  type text not null check (type in ('worship', 'word', 'workshop', 'games', 'meal', 'free_time', 'prayer', 'other')),
  speaker_id uuid references public.speakers(id) on delete set null,
  venue text,
  description text,
  scripture text,
  notes_md text,
  media_url text,
  is_updated boolean not null default false,  -- shows "Updated" badge after a live change
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at >= starts_at)
);
create index sessions_event_start_idx on public.sessions (event_id, starts_at);

------------------------------------------------------------------------------
-- Registrations (personal data) and the stricter health table
------------------------------------------------------------------------------
create table public.registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete restrict,
  reference text not null unique,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'waitlist', 'cancelled')),
  first_name text not null,
  last_name text not null,
  dob date not null,
  gender text check (gender in ('female', 'male', 'prefer_not_to_say')),
  phone text,
  email citext,
  home_church text,
  cell_group text,
  tshirt_size text check (tshirt_size in ('XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL')),
  emergency_name text,
  emergency_relation text,
  emergency_phone text,
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'deposit', 'paid', 'waived')),
  amount_paid_cents int not null default 0 check (amount_paid_cents >= 0),
  pop_file text,                       -- path in the private "proof-of-payment" bucket
  checked_in_at timestamptz,
  checked_in_by uuid references auth.users(id) on delete set null,
  magic_token_hash text unique,        -- sha256 of the booking link token; raw token is never stored
  waitlist_offer_expires_at timestamptz,
  anonymised_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index registrations_event_idx on public.registrations (event_id, status);
create index registrations_name_idx on public.registrations (event_id, lower(last_name), lower(first_name));

create table public.registration_health (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null unique references public.registrations(id) on delete cascade,
  allergies text,
  dietary text,
  medical text,
  medication text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- POPIA: every read of health info is logged.
create table public.health_access_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  registration_id uuid references public.registrations(id) on delete set null,
  event_id uuid references public.events(id) on delete set null,
  reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.guardian_consents (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null unique references public.registrations(id) on delete cascade,
  guardian_name text not null,
  guardian_phone text not null,
  guardian_email citext not null,
  consent_attend boolean not null default false,
  consent_medical boolean not null default false,
  consent_media boolean not null default false,
  consent_conduct boolean not null default false,
  token_hash text unique,              -- sha256 of the guardian's confirmation link token
  confirmed_at timestamptz,            -- set when the guardian confirms by email link
  ip inet,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Allocate the next booking reference for an event atomically: LYC27-0042.
create or replace function public.next_registration_reference(p_event_id uuid) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_prefix text; v_year text; v_n int;
begin
  update public.events
     set ref_counter = ref_counter + 1
   where id = p_event_id
  returning ref_prefix, to_char(starts_at at time zone 'Africa/Johannesburg', 'YY'), ref_counter
    into v_prefix, v_year, v_n;
  if v_n is null then raise exception 'Unknown event'; end if;
  return v_prefix || v_year || '-' || lpad(v_n::text, 4, '0');
end $$;
revoke execute on function public.next_registration_reference from anon, authenticated;

------------------------------------------------------------------------------
-- Content: news and announcement bar
------------------------------------------------------------------------------
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  body_md text not null default '',
  excerpt text,
  cover_image text,
  category text not null default 'announcement' check (category in ('announcement', 'camp_update', 'testimony', 'recap')),
  pinned boolean not null default false,
  published_at timestamptz,            -- null = draft
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index posts_published_idx on public.posts (published_at desc);

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  message text not null check (char_length(message) <= 200),
  link text,
  level text not null default 'info' check (level in ('info', 'urgent')),
  active_from timestamptz not null default now(),
  active_to timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

------------------------------------------------------------------------------
-- updated_at triggers
------------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['profiles','events','event_days','speakers','sessions','registrations',
    'registration_health','health_access_log','guardian_consents','posts','announcements']
  loop
    execute format('create trigger %I_updated_at before update on public.%I for each row execute function public.set_updated_at()', t, t);
  end loop;
end $$;

------------------------------------------------------------------------------
-- Row Level Security
------------------------------------------------------------------------------
alter table public.profiles            enable row level security;
alter table public.events              enable row level security;
alter table public.event_days          enable row level security;
alter table public.speakers            enable row level security;
alter table public.sessions            enable row level security;
alter table public.registrations       enable row level security;
alter table public.registration_health enable row level security;
alter table public.health_access_log   enable row level security;
alter table public.guardian_consents   enable row level security;
alter table public.posts               enable row level security;
alter table public.announcements       enable row level security;

-- profiles: you can read your own; admins read/update all. Inserts come from the auth trigger only.
create policy "own profile" on public.profiles for select to authenticated using (user_id = auth.uid());
create policy "admins read profiles" on public.profiles for select to authenticated using (public.is_admin());
create policy "admins update profiles" on public.profiles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- events: public sees published; staff see all; admins write.
create policy "public read published events" on public.events for select to anon, authenticated
  using (published or public.staff_role() is not null);
create policy "admins write events" on public.events for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- days + sessions: public sees those of published events; editors and admins write (programme changes).
create policy "public read days" on public.event_days for select to anon, authenticated
  using (exists (select 1 from public.events e where e.id = event_id and (e.published or public.staff_role() is not null)));
create policy "editors write days" on public.event_days for all to authenticated
  using (public.is_editor()) with check (public.is_editor());

create policy "public read sessions" on public.sessions for select to anon, authenticated
  using (exists (select 1 from public.events e where e.id = event_id and (e.published or public.staff_role() is not null)));
create policy "editors write sessions" on public.sessions for all to authenticated
  using (public.is_editor()) with check (public.is_editor());

-- speakers: public profile info.
create policy "public read speakers" on public.speakers for select to anon, authenticated using (true);
create policy "editors write speakers" on public.speakers for all to authenticated
  using (public.is_editor()) with check (public.is_editor());

-- registrations: ADMINS ONLY. Check-in volunteers use the limited functions below;
-- editors get nothing. Public inserts go via server (service role).
create policy "admins manage registrations" on public.registrations for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- guardian consents: admins read and correct; created/confirmed by server.
create policy "admins manage consents" on public.guardian_consents for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- registration_health: NO direct read policy for anyone. Admins read only through
-- admin_get_health(), which writes to health_access_log. Admins may correct entries.
create policy "admins update health" on public.registration_health for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "admins delete health" on public.registration_health for delete to authenticated
  using (public.is_admin());

-- health_access_log: admins can read it; rows are written only by the security-definer functions.
create policy "admins read health log" on public.health_access_log for select to authenticated using (public.is_admin());

-- posts: public sees published; editors manage.
create policy "public read posts" on public.posts for select to anon, authenticated
  using ((published_at is not null and published_at <= now()) or public.is_editor());
create policy "editors write posts" on public.posts for all to authenticated
  using (public.is_editor()) with check (public.is_editor());

-- announcements: public sees active ones; editors manage.
create policy "public read active announcements" on public.announcements for select to anon, authenticated
  using ((active_from <= now() and (active_to is null or active_to > now())) or public.is_editor());
create policy "editors write announcements" on public.announcements for all to authenticated
  using (public.is_editor()) with check (public.is_editor());

------------------------------------------------------------------------------
-- Health info: logged access for admins
------------------------------------------------------------------------------
create or replace function public.admin_get_health(p_event_id uuid, p_reason text default null)
returns table (registration_id uuid, reference text, first_name text, last_name text,
               allergies text, dietary text, medical text, medication text, notes text)
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Not allowed'; end if;
  insert into public.health_access_log (user_id, event_id, reason) values (auth.uid(), p_event_id, p_reason);
  return query
    select r.id, r.reference, r.first_name, r.last_name,
           h.allergies, h.dietary, h.medical, h.medication, h.notes
      from public.registrations r
      join public.registration_health h on h.registration_id = r.id
     where r.event_id = p_event_id and r.status <> 'cancelled';
end $$;
revoke execute on function public.admin_get_health from anon;

------------------------------------------------------------------------------
-- Check-in: name + ticket only, no contact or health data
------------------------------------------------------------------------------
create or replace function public.checkin_lookup(p_event_id uuid, p_query text)
returns table (id uuid, reference text, first_name text, last_name text, status text,
               payment_status text, checked_in_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_checkin() then raise exception 'Not allowed'; end if;
  return query
    select r.id, r.reference, r.first_name, r.last_name, r.status, r.payment_status, r.checked_in_at
      from public.registrations r
     where r.event_id = p_event_id
       and r.status in ('confirmed', 'pending')
       and (upper(r.reference) = upper(trim(p_query))
            or (char_length(trim(p_query)) >= 2
                and (r.first_name || ' ' || r.last_name) ilike '%' || trim(p_query) || '%'))
     order by r.last_name, r.first_name
     limit 20;
end $$;

create or replace function public.checkin_mark(p_registration_id uuid, p_arrived boolean default true)
returns timestamptz
language plpgsql security definer set search_path = public as $$
declare v timestamptz;
begin
  if not public.is_checkin() then raise exception 'Not allowed'; end if;
  update public.registrations
     set checked_in_at = case when p_arrived then coalesce(checked_in_at, now()) else null end,
         checked_in_by = case when p_arrived then auth.uid() else null end
   where id = p_registration_id
  returning checked_in_at into v;
  return v;
end $$;
revoke execute on function public.checkin_lookup, public.checkin_mark from anon;

------------------------------------------------------------------------------
-- Realtime: live programme and announcement bar
------------------------------------------------------------------------------
alter publication supabase_realtime add table public.sessions, public.announcements;

------------------------------------------------------------------------------
-- Storage buckets
------------------------------------------------------------------------------
-- Private: proof of payment (PDF/JPG/PNG, 5 MB). Uploaded via server with a signed upload URL.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('proof-of-payment', 'proof-of-payment', false, 5242880, array['application/pdf', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

-- Public: speaker photos, news covers, event covers (only media with consent).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do nothing;

create policy "admins read pop" on storage.objects for select to authenticated
  using (bucket_id = 'proof-of-payment' and public.is_admin());
create policy "editors upload media" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and public.is_editor());
create policy "editors update media" on storage.objects for update to authenticated
  using (bucket_id = 'media' and public.is_editor());
create policy "editors delete media" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and public.is_editor());

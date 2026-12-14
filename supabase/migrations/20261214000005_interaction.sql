-- Phase 5: interaction and extras.
-- Public submissions (questions, votes, prayer requests, testimonies, feedback) are
-- inserted by the server (service role) after validation and rate limiting, so the
-- public never gets direct write access to any table.

------------------------------------------------------------------------------
-- Ask the speaker (anonymous by default; shown only once a leader approves it)
------------------------------------------------------------------------------
create table public.questions (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  body text not null check (char_length(body) between 3 and 280),
  name text check (name is null or char_length(name) <= 40),
  status text not null default 'pending' check (status in ('pending', 'approved', 'answered', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index questions_session_idx on public.questions (session_id, status);
create trigger questions_updated_at before update on public.questions for each row execute function public.set_updated_at();
alter table public.questions enable row level security;
create policy "public read approved questions" on public.questions for select to anon, authenticated
  using (status in ('approved', 'answered') or public.is_editor());
create policy "editors moderate questions" on public.questions for update to authenticated
  using (public.is_editor()) with check (public.is_editor());
create policy "editors delete questions" on public.questions for delete to authenticated using (public.is_editor());

------------------------------------------------------------------------------
-- Live polls. Votes are anonymous: one per phone, kept as a hash of a random cookie.
------------------------------------------------------------------------------
create table public.polls (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  question text not null check (char_length(question) between 3 and 200),
  options jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) between 2 and 6),
  status text not null default 'draft' check (status in ('draft', 'open', 'closed')),
  show_results boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index polls_session_idx on public.polls (session_id);
create trigger polls_updated_at before update on public.polls for each row execute function public.set_updated_at();
alter table public.polls enable row level security;
create policy "public read live polls" on public.polls for select to anon, authenticated
  using (status <> 'draft' or public.is_editor());
create policy "editors manage polls" on public.polls for all to authenticated
  using (public.is_editor()) with check (public.is_editor());

create table public.poll_votes (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.polls(id) on delete cascade,
  option_index int not null check (option_index >= 0),
  voter_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (poll_id, voter_hash)
);
alter table public.poll_votes enable row level security; -- no policies: read through poll_results()

create or replace function public.poll_results(p_poll_id uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(option_index, n), '{}'::jsonb)
    from (select v.option_index, count(*) n
            from public.poll_votes v join public.polls p on p.id = v.poll_id
           where v.poll_id = p_poll_id and (p.status <> 'draft' or public.is_editor())
           group by 1) t
$$;
grant execute on function public.poll_results(uuid) to anon, authenticated;

------------------------------------------------------------------------------
-- Prayer requests: private to the prayer team (admins). Name optional, no contact
-- details. "Share publicly" requests appear on the prayer wall only once approved.
-- Deleted 90 days after they're sent (run_retention below).
------------------------------------------------------------------------------
create table public.prayer_requests (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references public.events(id) on delete set null,
  body text not null check (char_length(body) between 3 and 1000),
  name text check (name is null or char_length(name) <= 40),
  share_publicly boolean not null default false,
  status text not null default 'new' check (status in ('new', 'prayed', 'public', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger prayer_requests_updated_at before update on public.prayer_requests for each row execute function public.set_updated_at();
alter table public.prayer_requests enable row level security;
create policy "admins manage prayer" on public.prayer_requests for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
-- The public prayer wall: only requests the sender asked to share AND an admin approved.
-- The name is shown as the sender typed it (or left blank).
create or replace function public.prayer_wall(p_limit int default 50)
returns table (id uuid, body text, name text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select id, body, name, created_at from public.prayer_requests
   where status = 'public' and share_publicly
   order by created_at desc limit least(p_limit, 100)
$$;
grant execute on function public.prayer_wall(int) to anon, authenticated;

------------------------------------------------------------------------------
-- Testimonies: published once an editor approves.
------------------------------------------------------------------------------
create table public.testimonies (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references public.events(id) on delete set null,
  name text not null check (char_length(name) between 1 and 40),
  body text not null check (char_length(body) between 20 and 3000),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger testimonies_updated_at before update on public.testimonies for each row execute function public.set_updated_at();
alter table public.testimonies enable row level security;
create policy "public read approved testimonies" on public.testimonies for select to anon, authenticated
  using (status = 'approved' or public.is_editor());
create policy "editors moderate testimonies" on public.testimonies for update to authenticated
  using (public.is_editor()) with check (public.is_editor());
create policy "editors delete testimonies" on public.testimonies for delete to authenticated using (public.is_editor());

------------------------------------------------------------------------------
-- Post-camp feedback: anonymous (not linked to a booking).
------------------------------------------------------------------------------
create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  highlight text check (highlight is null or char_length(highlight) <= 1000),
  improve text check (improve is null or char_length(improve) <= 1000),
  come_back text check (come_back in ('yes', 'maybe', 'no')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index feedback_event_idx on public.feedback (event_id);
alter table public.feedback enable row level security;
create policy "admins read feedback" on public.feedback for select to authenticated using (public.is_admin());
create policy "admins delete feedback" on public.feedback for delete to authenticated using (public.is_admin());

------------------------------------------------------------------------------
-- Photo galleries (editors upload; only photos with media consent, see ADMIN-GUIDE).
------------------------------------------------------------------------------
create table public.albums (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references public.events(id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger albums_updated_at before update on public.albums for each row execute function public.set_updated_at();
alter table public.albums enable row level security;
create policy "public read published albums" on public.albums for select to anon, authenticated
  using (published or public.is_editor());
create policy "editors manage albums" on public.albums for all to authenticated
  using (public.is_editor()) with check (public.is_editor());

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  album_id uuid not null references public.albums(id) on delete cascade,
  url text not null,
  path text not null,               -- in the media bucket, for deleting
  width int, height int,
  caption text check (caption is null or char_length(caption) <= 200),
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index photos_album_idx on public.photos (album_id, sort_order);
alter table public.photos enable row level security;
create policy "public read photos of published albums" on public.photos for select to anon, authenticated
  using (exists (select 1 from public.albums a where a.id = album_id and (a.published or public.is_editor())));
create policy "editors manage photos" on public.photos for all to authenticated
  using (public.is_editor()) with check (public.is_editor());

-- Who must NOT appear in photos: names only, for editors and photographers.
-- (Under-18s whose parent said no, or hasn't confirmed yet.)
create or replace function public.media_optouts(p_event_id uuid)
returns table (first_name text, last_name text, reason text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_editor() then raise exception 'Not allowed'; end if;
  return query
    select r.first_name, r.last_name,
           case when g.confirmed_at is null then 'Parent consent not confirmed' else 'Parent said no to photos' end
      from public.registrations r
      join public.guardian_consents g on g.registration_id = r.id
     where r.event_id = p_event_id and r.status in ('pending', 'confirmed') and r.is_minor
       and (g.confirmed_at is null or not g.consent_media)
     order by r.last_name, r.first_name;
end $$;
revoke execute on function public.media_optouts from public, anon;
grant execute on function public.media_optouts to authenticated;

------------------------------------------------------------------------------
-- "Email everyone registered": an audit log of every broadcast.
------------------------------------------------------------------------------
create table public.email_broadcasts (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references public.events(id) on delete set null,
  sent_by uuid references auth.users(id) on delete set null,
  audience text not null,
  subject text not null,
  body text not null,
  recipients int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.email_broadcasts enable row level security;
create policy "admins read broadcasts" on public.email_broadcasts for select to authenticated using (public.is_admin());

------------------------------------------------------------------------------
-- Realtime for the live session page and projector screen.
------------------------------------------------------------------------------
alter publication supabase_realtime add table public.questions, public.polls;

------------------------------------------------------------------------------
-- Retention: prayer requests 90 days; feedback text kept (anonymous).
------------------------------------------------------------------------------
create or replace function public.run_prayer_retention() returns int
language sql security definer set search_path = public as $$
  with d as (delete from public.prayer_requests where created_at < now() - interval '90 days' returning 1)
  select count(*)::int from d
$$;
revoke execute on function public.run_prayer_retention from public, anon, authenticated;

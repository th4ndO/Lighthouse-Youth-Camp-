-- Leaders shown on the About page: the lead pastor / main leader, then the youth team.
-- Public profile info only (name, role, short bio, photo), managed by editors and admins.

create table public.leaders (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  role text not null check (char_length(role) between 1 and 80),
  bio text check (char_length(bio) <= 2000),
  photo text,
  is_lead boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Only one main leader / pastor at a time.
create unique index leaders_one_lead on public.leaders (is_lead) where is_lead;
create index leaders_order on public.leaders (sort_order, name);

create trigger leaders_updated_at before update on public.leaders
  for each row execute function public.set_updated_at();

alter table public.leaders enable row level security;

create policy "public read leaders" on public.leaders for select to anon, authenticated using (true);
create policy "editors write leaders" on public.leaders for all to authenticated
  using (public.is_editor()) with check (public.is_editor());

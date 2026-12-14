-- Performance advisor: evaluate auth.uid() once per query, not once per row.
drop policy "own profile" on public.profiles;
create policy "own profile" on public.profiles for select to authenticated
  using (user_id = (select auth.uid()));

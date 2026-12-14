-- Security advisor fixes after the first live apply.
--
-- Postgres gives EXECUTE on every new function to PUBLIC, so `revoke ... from anon`
-- alone left several SECURITY DEFINER functions callable by signed-out visitors
-- through /rest/v1/rpc. Their own role checks already refuse anon, but they
-- shouldn't be reachable at all.
--
-- Deliberately left callable by anon:
--   staff_role / is_admin / is_editor / is_checkin: RLS policies for anon call them.
--   event_spots_taken / poll_results / prayer_wall: public aggregates by design.

-- Trigger functions: never called directly (triggers fire regardless of EXECUTE).
revoke execute on function public.handle_new_user()           from public, anon, authenticated;
revoke execute on function public.prevent_self_role_change()  from public, anon, authenticated;
revoke execute on function public.trg_registration_payment()  from public, anon, authenticated;
revoke execute on function public.trg_consent_confirmed()     from public, anon, authenticated;

-- Only called from inside other SECURITY DEFINER functions.
revoke execute on function public.refresh_registration_status(uuid) from public, anon, authenticated;

-- Staff functions: signed-in staff only (each checks the role itself).
revoke execute on function public.admin_event_stats(uuid)              from public, anon;
revoke execute on function public.checkin_lookup(uuid, text)           from public, anon;
revoke execute on function public.checkin_mark(uuid, boolean)          from public, anon;
grant  execute on function public.admin_event_stats(uuid)              to authenticated;
grant  execute on function public.checkin_lookup(uuid, text)           to authenticated;
grant  execute on function public.checkin_mark(uuid, boolean)          to authenticated;

-- Fixed search_path for the updated_at trigger.
alter function public.set_updated_at() set search_path = '';

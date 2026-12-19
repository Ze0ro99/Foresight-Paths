create or replace function public.pi_portal_sso_prune_expired(p_batch_size integer default 100)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_limit integer := greatest(1, least(coalesce(p_batch_size, 100), 1000));
  v_codes integer := 0;
  v_portals integer := 0;
  v_sessions integer := 0;
begin
  with doomed as (
    select code_hash from private.pi_portal_sso_handoff_codes
     where expires_at < now() - interval '5 minutes'
        or consumed_at < now() - interval '5 minutes'
     order by created_at limit v_limit
  )
  delete from private.pi_portal_sso_handoff_codes c using doomed d
   where c.code_hash = d.code_hash;
  get diagnostics v_codes = row_count;

  with doomed as (
    select portal_session_id from private.pi_portal_sso_portal_sessions
     where expires_at < now() - interval '1 hour'
        or revoked_at < now() - interval '1 hour'
     order by created_at limit v_limit
  )
  delete from private.pi_portal_sso_portal_sessions p using doomed d
   where p.portal_session_id = d.portal_session_id;
  get diagnostics v_portals = row_count;

  with doomed as (
    select session_id from private.pi_portal_sso_sessions s
     where (s.expires_at < now() - interval '7 days'
         or s.revoked_at < now() - interval '7 days')
       and not exists (
         select 1 from private.pi_portal_sso_portal_sessions p
          where p.session_id = s.session_id
            and p.expires_at > now() and p.revoked_at is null
       )
     order by s.created_at limit v_limit
  )
  delete from private.pi_portal_sso_sessions s using doomed d
   where s.session_id = d.session_id;
  get diagnostics v_sessions = row_count;

  return v_codes + v_portals + v_sessions;
end;
$$;

revoke all on function public.pi_portal_sso_prune_expired(integer) from public, anon, authenticated;
grant execute on function public.pi_portal_sso_prune_expired(integer) to service_role;

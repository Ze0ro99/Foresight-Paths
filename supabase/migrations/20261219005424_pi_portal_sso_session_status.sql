create or replace function public.pi_portal_sso_is_session_active(
  p_session_id uuid,
  p_network text
)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select exists (
    select 1
      from private.pi_portal_sso_sessions s
     where s.session_id = p_session_id
       and p_network = 'testnet'
       and s.network = 'testnet'
       and s.revoked_at is null
       and s.expires_at > now()
  );
$$;

revoke all on function public.pi_portal_sso_is_session_active(uuid,text) from public, anon, authenticated;
grant execute on function public.pi_portal_sso_is_session_active(uuid,text) to service_role;

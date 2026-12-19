create or replace function public.pi_portal_sso_issue_handoff(
  p_code_hash text,
  p_state_hash text,
  p_session_id uuid,
  p_client_id text,
  p_origin text,
  p_network text,
  p_expires_at timestamptz
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v private.pi_portal_sso_sessions;
  v_recent_minute integer;
  v_recent_ten_minutes integer;
begin
  if p_code_hash is null or p_code_hash !~ '^[a-f0-9]{64}$'
    or p_state_hash is null or p_state_hash !~ '^[a-f0-9]{64}$'
    or p_session_id is null
    or p_client_id is null or p_client_id !~ '^[a-z0-9-]{3,80}$'
    or p_origin is null or p_origin !~ '^https://[A-Za-z0-9.-]+(:[0-9]{1,5})?$'
    or p_network is distinct from 'testnet'
    or p_expires_at is null or p_expires_at <= now()
    or p_expires_at > now() + interval '60 seconds' then
    raise exception 'Invalid Testnet SSO handoff request';
  end if;

  select * into v
    from private.pi_portal_sso_sessions
   where session_id = p_session_id
   for update;

  if not found or v.network <> p_network or v.revoked_at is not null or v.expires_at <= now() then
    return false;
  end if;

  select count(*)::integer into v_recent_minute
    from private.pi_portal_sso_handoff_codes
   where session_id = p_session_id
     and created_at >= now() - interval '1 minute';

  select count(*)::integer into v_recent_ten_minutes
    from private.pi_portal_sso_handoff_codes
   where session_id = p_session_id
     and created_at >= now() - interval '10 minutes';

  if v_recent_minute >= 5 or v_recent_ten_minutes >= 10 then
    return false;
  end if;

  insert into private.pi_portal_sso_handoff_codes
    (code_hash, state_hash, session_id, client_id, origin, network, expires_at)
  values
    (p_code_hash, p_state_hash, p_session_id, p_client_id, p_origin, p_network, p_expires_at);

  return true;
end;
$$;

revoke all on function public.pi_portal_sso_issue_handoff(text,text,uuid,text,text,text,timestamptz) from public, anon, authenticated;
grant execute on function public.pi_portal_sso_issue_handoff(text,text,uuid,text,text,text,timestamptz) to service_role;

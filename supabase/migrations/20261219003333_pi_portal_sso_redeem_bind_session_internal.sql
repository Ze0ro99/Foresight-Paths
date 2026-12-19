drop function if exists public.pi_portal_sso_redeem_handoff(text,text,uuid,text,text,text,uuid);

create or replace function public.pi_portal_sso_redeem_handoff(
  p_code_hash text,
  p_state_hash text,
  p_client_id text,
  p_origin text,
  p_network text,
  p_portal_session_id uuid
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  c private.pi_portal_sso_handoff_codes;
  s private.pi_portal_sso_sessions;
  v_portal_expires_at timestamptz;
begin
  if p_code_hash is null or p_code_hash !~ '^[a-f0-9]{64}$'
    or p_state_hash is null or p_state_hash !~ '^[a-f0-9]{64}$'
    or p_portal_session_id is null
    or p_client_id is null
    or p_origin is null
    or p_network is distinct from 'testnet' then
    return null;
  end if;

  select * into c
    from private.pi_portal_sso_handoff_codes
   where code_hash = p_code_hash
   for update;

  if not found
    or c.consumed_at is not null
    or c.expires_at <= now()
    or c.state_hash <> p_state_hash
    or c.client_id <> p_client_id
    or c.origin <> p_origin
    or c.network <> p_network then
    return null;
  end if;

  select * into s
    from private.pi_portal_sso_sessions
   where session_id = c.session_id
   for update;

  if not found or s.revoked_at is not null or s.expires_at <= now() or s.network <> p_network then
    return null;
  end if;

  v_portal_expires_at := least(s.expires_at, now() + interval '15 minutes');
  update private.pi_portal_sso_handoff_codes
     set consumed_at = now()
   where code_hash = p_code_hash;

  insert into private.pi_portal_sso_portal_sessions
    (portal_session_id, session_id, client_id, origin, network, expires_at)
  values
    (p_portal_session_id, c.session_id, c.client_id, c.origin, c.network, v_portal_expires_at);

  return jsonb_build_object(
    'portal_session_id', p_portal_session_id,
    'session_id', s.session_id,
    'pi_uid', s.pi_uid,
    'username', s.username,
    'wallet_address', s.wallet_address,
    'network', s.network,
    'portal_expires_at', v_portal_expires_at,
    'session_expires_at', s.expires_at
  );
end;
$$;

revoke all on function public.pi_portal_sso_redeem_handoff(text,text,text,text,text,uuid) from public, anon, authenticated;
grant execute on function public.pi_portal_sso_redeem_handoff(text,text,text,text,text,uuid) to service_role;

create schema if not exists private;

-- Testnet-only session registry. No Pi access tokens, payment metadata, receipts,
-- wallet secrets, entitlements or financial records are stored here.
create table if not exists private.pi_portal_sso_sessions (
  session_id uuid primary key,
  pi_uid text not null check (char_length(btrim(pi_uid)) between 3 and 256),
  username text not null check (char_length(btrim(username)) between 1 and 64),
  wallet_address text,
  network text not null check (network = 'testnet'),
  issued_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  check (expires_at > issued_at),
  check (expires_at <= issued_at + interval '24 hours'),
  check (wallet_address is null or wallet_address ~ '^G[A-Z2-7]{55}$')
);

create table if not exists private.pi_portal_sso_handoff_codes (
  code_hash text primary key check (code_hash ~ '^[a-f0-9]{64}$'),
  state_hash text not null check (state_hash ~ '^[a-f0-9]{64}$'),
  session_id uuid not null references private.pi_portal_sso_sessions(session_id) on delete cascade,
  client_id text not null check (client_id ~ '^[a-z0-9-]{3,80}$'),
  origin text not null check (origin ~ '^https://[A-Za-z0-9.-]+(:[0-9]{1,5})?$'),
  network text not null check (network = 'testnet'),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  consumed_at timestamptz,
  check (expires_at > created_at),
  check (expires_at <= created_at + interval '60 seconds')
);

create index if not exists pi_portal_sso_handoff_expiry_idx
  on private.pi_portal_sso_handoff_codes (expires_at);
create index if not exists pi_portal_sso_handoff_session_idx
  on private.pi_portal_sso_handoff_codes (session_id, created_at desc);

create table if not exists private.pi_portal_sso_portal_sessions (
  portal_session_id uuid primary key,
  session_id uuid not null references private.pi_portal_sso_sessions(session_id) on delete cascade,
  client_id text not null check (client_id ~ '^[a-z0-9-]{3,80}$'),
  origin text not null check (origin ~ '^https://[A-Za-z0-9.-]+(:[0-9]{1,5})?$'),
  network text not null check (network = 'testnet'),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  check (expires_at > created_at),
  check (expires_at <= created_at + interval '15 minutes')
);

create index if not exists pi_portal_sso_portal_sessions_session_idx
  on private.pi_portal_sso_portal_sessions (session_id);
create index if not exists pi_portal_sso_portal_sessions_expiry_idx
  on private.pi_portal_sso_portal_sessions (expires_at);

alter table private.pi_portal_sso_sessions enable row level security;
alter table private.pi_portal_sso_handoff_codes enable row level security;
alter table private.pi_portal_sso_portal_sessions enable row level security;

revoke all on table
  private.pi_portal_sso_sessions,
  private.pi_portal_sso_handoff_codes,
  private.pi_portal_sso_portal_sessions
from public, anon, authenticated;
grant select, insert, update, delete on table
  private.pi_portal_sso_sessions,
  private.pi_portal_sso_handoff_codes,
  private.pi_portal_sso_portal_sessions
to service_role;
grant usage on schema private to service_role;

create or replace function public.pi_portal_sso_register_session(
  p_session_id uuid, p_pi_uid text, p_username text, p_wallet_address text,
  p_network text, p_expires_at timestamptz
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare v private.pi_portal_sso_sessions;
begin
  if p_session_id is null
    or p_pi_uid is null or char_length(btrim(p_pi_uid)) not between 3 and 256
    or p_username is null or char_length(btrim(p_username)) not between 1 and 64
    or p_network <> 'testnet'
    or p_expires_at is null or p_expires_at <= now()
    or p_expires_at > now() + interval '24 hours'
    or (p_wallet_address is not null and p_wallet_address !~ '^G[A-Z2-7]{55}$') then
    raise exception 'Invalid Testnet SSO session registration';
  end if;

  insert into private.pi_portal_sso_sessions
    (session_id, pi_uid, username, wallet_address, network, issued_at, expires_at)
  values
    (p_session_id, p_pi_uid, p_username, p_wallet_address, p_network, now(), p_expires_at)
  on conflict (session_id) do update
    set username = excluded.username,
        wallet_address = excluded.wallet_address,
        expires_at = least(private.pi_portal_sso_sessions.expires_at, excluded.expires_at)
    where private.pi_portal_sso_sessions.pi_uid = excluded.pi_uid
      and private.pi_portal_sso_sessions.network = excluded.network
      and private.pi_portal_sso_sessions.revoked_at is null;

  select * into v from private.pi_portal_sso_sessions where session_id = p_session_id;
  return found and v.pi_uid = p_pi_uid and v.username = p_username
    and v.wallet_address is not distinct from p_wallet_address
    and v.network = p_network and v.revoked_at is null and v.expires_at > now();
end;
$$;

create or replace function public.pi_portal_sso_issue_handoff(
  p_code_hash text, p_state_hash text, p_session_id uuid, p_client_id text,
  p_origin text, p_network text, p_expires_at timestamptz
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare v private.pi_portal_sso_sessions;
begin
  if p_code_hash is null or p_code_hash !~ '^[a-f0-9]{64}$'
    or p_state_hash is null or p_state_hash !~ '^[a-f0-9]{64}$'
    or p_session_id is null
    or p_client_id is null or p_client_id !~ '^[a-z0-9-]{3,80}$'
    or p_origin is null or p_origin !~ '^https://[A-Za-z0-9.-]+(:[0-9]{1,5})?$'
    or p_network <> 'testnet'
    or p_expires_at is null or p_expires_at <= now()
    or p_expires_at > now() + interval '60 seconds' then
    raise exception 'Invalid Testnet SSO handoff request';
  end if;

  select * into v from private.pi_portal_sso_sessions
   where session_id = p_session_id for update;
  if not found or v.network <> p_network or v.revoked_at is not null or v.expires_at <= now() then
    return false;
  end if;

  insert into private.pi_portal_sso_handoff_codes
    (code_hash, state_hash, session_id, client_id, origin, network, expires_at)
  values (p_code_hash, p_state_hash, p_session_id, p_client_id, p_origin, p_network, p_expires_at);
  return true;
end;
$$;

-- Initial redemption signature. The following migration narrows it so the
-- client cannot supply the host session id.
create or replace function public.pi_portal_sso_redeem_handoff(
  p_code_hash text, p_state_hash text, p_session_id uuid, p_client_id text,
  p_origin text, p_network text, p_portal_session_id uuid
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
    or p_session_id is null or p_portal_session_id is null
    or p_client_id is null or p_origin is null or p_network <> 'testnet' then
    return null;
  end if;

  select * into c from private.pi_portal_sso_handoff_codes
   where code_hash = p_code_hash for update;
  if not found or c.consumed_at is not null or c.expires_at <= now()
    or c.state_hash <> p_state_hash or c.session_id <> p_session_id
    or c.client_id <> p_client_id or c.origin <> p_origin or c.network <> p_network then
    return null;
  end if;

  select * into s from private.pi_portal_sso_sessions
   where session_id = c.session_id for update;
  if not found or s.revoked_at is not null or s.expires_at <= now() or s.network <> p_network then
    return null;
  end if;

  v_portal_expires_at := least(s.expires_at, now() + interval '15 minutes');
  update private.pi_portal_sso_handoff_codes set consumed_at = now() where code_hash = p_code_hash;
  insert into private.pi_portal_sso_portal_sessions
    (portal_session_id, session_id, client_id, origin, network, expires_at)
  values
    (p_portal_session_id, c.session_id, c.client_id, c.origin, c.network, v_portal_expires_at);

  return jsonb_build_object(
    'portal_session_id', p_portal_session_id, 'session_id', s.session_id,
    'pi_uid', s.pi_uid, 'username', s.username, 'wallet_address', s.wallet_address,
    'network', s.network, 'portal_expires_at', v_portal_expires_at,
    'session_expires_at', s.expires_at
  );
end;
$$;

create or replace function public.pi_portal_sso_introspect_portal_session(
  p_portal_session_id uuid, p_client_id text, p_origin text, p_network text
)
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare p private.pi_portal_sso_portal_sessions; s private.pi_portal_sso_sessions;
begin
  if p_portal_session_id is null or p_client_id is null or p_origin is null or p_network <> 'testnet' then
    return jsonb_build_object('active', false);
  end if;
  select * into p from private.pi_portal_sso_portal_sessions
   where portal_session_id = p_portal_session_id and client_id = p_client_id
     and origin = p_origin and network = p_network;
  if not found or p.revoked_at is not null or p.expires_at <= now() then
    return jsonb_build_object('active', false);
  end if;
  select * into s from private.pi_portal_sso_sessions where session_id = p.session_id;
  if not found or s.revoked_at is not null or s.expires_at <= now() or s.network <> p_network then
    return jsonb_build_object('active', false);
  end if;
  return jsonb_build_object(
    'active', true, 'portal_session_id', p.portal_session_id,
    'session_id', s.session_id, 'pi_uid', s.pi_uid, 'username', s.username,
    'wallet_address', s.wallet_address, 'network', s.network,
    'portal_expires_at', p.expires_at, 'session_expires_at', s.expires_at
  );
end;
$$;

create or replace function public.pi_portal_sso_revoke_portal_session(
  p_portal_session_id uuid, p_client_id text, p_origin text, p_network text
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if p_portal_session_id is null or p_client_id is null or p_origin is null or p_network <> 'testnet' then
    return false;
  end if;
  update private.pi_portal_sso_portal_sessions set revoked_at = coalesce(revoked_at, now())
   where portal_session_id = p_portal_session_id and client_id = p_client_id
     and origin = p_origin and network = p_network;
  return found;
end;
$$;

create or replace function public.pi_portal_sso_revoke_session(p_session_id uuid, p_network text)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if p_session_id is null or p_network <> 'testnet' then return false; end if;
  update private.pi_portal_sso_sessions set revoked_at = coalesce(revoked_at, now())
   where session_id = p_session_id and network = p_network;
  if not found then return false; end if;
  update private.pi_portal_sso_portal_sessions set revoked_at = coalesce(revoked_at, now())
   where session_id = p_session_id and network = p_network;
  return true;
end;
$$;

revoke all on function public.pi_portal_sso_register_session(uuid,text,text,text,text,timestamptz) from public, anon, authenticated;
revoke all on function public.pi_portal_sso_issue_handoff(text,text,uuid,text,text,text,timestamptz) from public, anon, authenticated;
revoke all on function public.pi_portal_sso_redeem_handoff(text,text,uuid,text,text,text,uuid) from public, anon, authenticated;
revoke all on function public.pi_portal_sso_introspect_portal_session(uuid,text,text,text) from public, anon, authenticated;
revoke all on function public.pi_portal_sso_revoke_portal_session(uuid,text,text,text) from public, anon, authenticated;
revoke all on function public.pi_portal_sso_revoke_session(uuid,text) from public, anon, authenticated;

grant execute on function public.pi_portal_sso_register_session(uuid,text,text,text,text,timestamptz) to service_role;
grant execute on function public.pi_portal_sso_issue_handoff(text,text,uuid,text,text,text,timestamptz) to service_role;
grant execute on function public.pi_portal_sso_redeem_handoff(text,text,uuid,text,text,text,uuid) to service_role;
grant execute on function public.pi_portal_sso_introspect_portal_session(uuid,text,text,text) to service_role;
grant execute on function public.pi_portal_sso_revoke_portal_session(uuid,text,text,text) to service_role;
grant execute on function public.pi_portal_sso_revoke_session(uuid,text) to service_role;

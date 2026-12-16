-- Foresight-Paths V1 Release Schema Additions:
-- 1. Public marketplace asset listings (`private | for_rent | votable`)
-- 2. Governance proposals & Sybil-resistant verified votes (one vote per Pi UID per proposal)
-- 3. Sanitized HTTPS App Inspection reports
-- 4. Private prepaid micro-credit balances & x402 batch vouchers
-- 5. Hardened service_role RPCs executing atomic double-entry ledger transfers

create table if not exists public.marketplace_assets (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9_-]{3,80}$'),
  asset_kind text not null check (asset_kind in ('mcp_agent','pirc2_contract','subscription_pack')),
  visibility text not null default 'private' check (visibility in ('private','for_rent','votable')),
  price_pi numeric(30,7) not null check (price_pi >= 0.0000001),
  title text not null check (length(title) between 2 and 240),
  summary text not null default '',
  concern_tags text[] not null default '{}',
  creator_uid text not null default 'foresight_core',
  capability_level text not null default 'sandbox_ready' check (capability_level in ('demo','prototype','sandbox_ready')),
  origin text not null default 'catalog' check (origin in ('catalog','developer','auto_risk_signal','app_inspector')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists marketplace_assets_vis_idx on public.marketplace_assets (visibility, updated_at desc);

create table if not exists public.governance_proposals (
  id text primary key,
  kind text not null check (kind in ('fee_router_policy','security_guard','telemetry_optimization','marketplace_asset')),
  activation_track text not null check (activation_track in ('pioneer_vote','team_urgent')),
  status text not null default 'voting' check (status in ('voting','staged_rollout','activated','rejected')),
  title text not null,
  summary text not null,
  quorum_required integer not null default 100 check (quorum_required >= 1),
  votes_for integer not null default 0 check (votes_for >= 0),
  votes_against integer not null default 0 check (votes_against >= 0),
  origin text not null default 'seed_baseline',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.governance_votes (
  id uuid primary key default gen_random_uuid(),
  proposal_id text not null references public.governance_proposals(id) on delete cascade,
  pi_user_uid text not null,
  direction text not null check (direction in ('for','against')),
  activation_track text not null default 'pioneer_vote' check (activation_track in ('pioneer_vote','team_urgent')),
  created_at timestamptz not null default now(),
  unique (proposal_id, pi_user_uid)
);

create table if not exists public.app_inspection_reports (
  id uuid primary key default gen_random_uuid(),
  inspected_url text not null check (inspected_url ~ '^https://'),
  readiness_score smallint not null check (readiness_score between 0 and 100),
  http_status integer not null,
  response_ms integer not null,
  summary_flags jsonb not null default '{}'::jsonb,
  recommended_price_pi numeric(30,7) not null default 0.0001 check (recommended_price_pi >= 0.0000001),
  inspected_at timestamptz not null default now()
);

create table if not exists private.prepaid_balances (
  pi_user_uid text primary key,
  balance_pi numeric(30,7) not null default 0 check (balance_pi >= 0),
  total_deposited_pi numeric(30,7) not null default 0 check (total_deposited_pi >= 0),
  total_spent_pi numeric(30,7) not null default 0 check (total_spent_pi >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists private.x402_batch_vouchers (
  id uuid primary key default gen_random_uuid(),
  idempotency_key text not null unique,
  pi_user_uid text not null,
  asset_slug text not null,
  amount_pi numeric(30,7) not null check (amount_pi >= 0.0000001),
  batch_status text not null default 'queued' check (batch_status in ('queued','settled','expired')),
  horizon_base_fee_stroops bigint not null default 100000 check (horizon_base_fee_stroops >= 100000),
  voucher_digest text not null,
  created_at timestamptz not null default now()
);
create index if not exists x402_vouchers_user_idx on private.x402_batch_vouchers (pi_user_uid, created_at desc);

-- RLS Policies
alter table public.marketplace_assets enable row level security;
alter table public.governance_proposals enable row level security;
alter table public.governance_votes enable row level security;
alter table public.app_inspection_reports enable row level security;
alter table private.prepaid_balances enable row level security;
alter table private.x402_batch_vouchers enable row level security;

drop policy if exists "public read rentable marketplace assets" on public.marketplace_assets;
create policy "public read rentable marketplace assets"
  on public.marketplace_assets for select to anon, authenticated
  using (visibility in ('for_rent','votable'));

drop policy if exists "public read governance proposals" on public.governance_proposals;
create policy "public read governance proposals"
  on public.governance_proposals for select to anon, authenticated
  using (true);

drop policy if exists "public read app inspection summaries" on public.app_inspection_reports;
create policy "public read app inspection summaries"
  on public.app_inspection_reports for select to anon, authenticated
  using (true);

revoke insert, update, delete, truncate, references, trigger on public.marketplace_assets, public.governance_proposals, public.governance_votes, public.app_inspection_reports from anon, authenticated;
grant select on public.marketplace_assets, public.governance_proposals, public.app_inspection_reports to anon, authenticated;
grant all privileges on public.marketplace_assets, public.governance_proposals, public.governance_votes, public.app_inspection_reports to service_role;

revoke all on private.prepaid_balances, private.x402_batch_vouchers from public, anon, authenticated;
grant all privileges on private.prepaid_balances, private.x402_batch_vouchers to service_role;

-- Service-role RPCs
create or replace function public.get_or_init_prepaid_balance(p_user_uid text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v private.prepaid_balances;
begin
  if p_user_uid is null or length(trim(p_user_uid)) < 3 then
    raise exception 'Invalid Pi user UID';
  end if;
  insert into private.prepaid_balances (pi_user_uid) values (p_user_uid)
  on conflict (pi_user_uid) do nothing;

  select * into v from private.prepaid_balances where pi_user_uid = p_user_uid;
  return to_jsonb(v);
end;
$$;

create or replace function public.charge_micro_service_from_prepaid(
  p_user_uid text,
  p_creator_uid text,
  p_asset_slug text,
  p_amount_pi numeric,
  p_idempotency_key text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_balance numeric(30,7);
  v_tx_id uuid;
  v_user_acct uuid;
  v_creator_acct uuid;
  v_platform_acct uuid;
  v_fee numeric(30,7);
  v_net numeric(30,7);
begin
  if p_user_uid is null or p_amount_pi < 0.0000001 or p_idempotency_key is null or length(p_idempotency_key) < 8 then
    raise exception 'Invalid micro-charge parameters';
  end if;

  -- Idempotency check
  select id into v_tx_id from private.ledger_transactions where idempotency_key = 'micro:' || p_idempotency_key;
  if found then
    select balance_pi into v_balance from private.prepaid_balances where pi_user_uid = p_user_uid;
    return jsonb_build_object('idempotent', true, 'transaction_id', v_tx_id, 'remaining_balance_pi', coalesce(v_balance, 0));
  end if;

  insert into private.prepaid_balances (pi_user_uid) values (p_user_uid) on conflict (pi_user_uid) do nothing;

  select balance_pi into v_balance from private.prepaid_balances where pi_user_uid = p_user_uid for update;
  if v_balance < p_amount_pi then
    raise exception 'Insufficient prepaid Pi balance';
  end if;

  update private.prepaid_balances
     set balance_pi = balance_pi - p_amount_pi,
         total_spent_pi = total_spent_pi + p_amount_pi,
         updated_at = now()
   where pi_user_uid = p_user_uid
   returning balance_pi into v_balance;

  -- Ensure double-entry ledger accounts
  insert into private.ledger_accounts (account_code, owner_pi_uid, account_type)
  values ('user:' || p_user_uid, p_user_uid, 'user_credit')
  on conflict (account_code) do nothing;
  select id into v_user_acct from private.ledger_accounts where account_code = 'user:' || p_user_uid;

  insert into private.ledger_accounts (account_code, owner_pi_uid, account_type)
  values ('merchant:' || coalesce(nullif(p_creator_uid, ''), 'foresight_core'), coalesce(nullif(p_creator_uid, ''), 'foresight_core'), 'merchant_payable')
  on conflict (account_code) do nothing;
  select id into v_creator_acct from private.ledger_accounts where account_code = 'merchant:' || coalesce(nullif(p_creator_uid, ''), 'foresight_core');

  insert into private.ledger_accounts (account_code, owner_pi_uid, account_type)
  values ('platform:clearing', 'platform', 'platform_clearing')
  on conflict (account_code) do nothing;
  select id into v_platform_acct from private.ledger_accounts where account_code = 'platform:clearing';

  v_fee := round(p_amount_pi * 0.05, 7);
  v_net := p_amount_pi - v_fee;

  insert into private.ledger_transactions (idempotency_key, transaction_type, network, status, posted_at)
  values ('micro:' || p_idempotency_key, 'service_charge', 'testnet', 'posted', now())
  returning id into v_tx_id;

  insert into private.ledger_entries (transaction_id, account_id, entry_side, amount_pi)
  values (v_tx_id, v_user_acct, 'debit', p_amount_pi);

  if v_net > 0 then
    insert into private.ledger_entries (transaction_id, account_id, entry_side, amount_pi)
    values (v_tx_id, v_creator_acct, 'credit', v_net);
  end if;

  if v_fee > 0 then
    insert into private.ledger_entries (transaction_id, account_id, entry_side, amount_pi)
    values (v_tx_id, v_platform_acct, 'credit', v_fee);
  end if;

  return jsonb_build_object(
    'idempotent', false,
    'transaction_id', v_tx_id,
    'charged_pi', p_amount_pi,
    'creator_payable_pi', v_net,
    'platform_fee_pi', v_fee,
    'asset_slug', p_asset_slug,
    'remaining_balance_pi', v_balance
  );
end;
$$;

create or replace function public.record_governance_vote(
  p_proposal_id text,
  p_user_uid text,
  p_direction text,
  p_track text default 'pioneer_vote'
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_prop public.governance_proposals;
begin
  if p_direction not in ('for','against') or p_track not in ('pioneer_vote','team_urgent') then
    raise exception 'Invalid governance vote parameters';
  end if;

  insert into public.governance_votes (proposal_id, pi_user_uid, direction, activation_track)
  values (p_proposal_id, p_user_uid, p_direction, p_track);

  update public.governance_proposals
     set votes_for = votes_for + case when p_direction = 'for' then 1 else 0 end,
         votes_against = votes_against + case when p_direction = 'against' then 1 else 0 end,
         status = case
           when votes_for + case when p_direction = 'for' then 1 else 0 end >= quorum_required then 'staged_rollout'
           else status
         end,
         updated_at = now()
   where id = p_proposal_id
   returning * into v_prop;

  return to_jsonb(v_prop);
end;
$$;

revoke all on function public.get_or_init_prepaid_balance(text) from public, anon, authenticated;
revoke all on function public.charge_micro_service_from_prepaid(text,text,text,numeric,text) from public, anon, authenticated;
revoke all on function public.record_governance_vote(text,text,text,text) from public, anon, authenticated;

grant execute on function public.get_or_init_prepaid_balance(text) to service_role;
grant execute on function public.charge_micro_service_from_prepaid(text,text,text,numeric,text) to service_role;
grant execute on function public.record_governance_vote(text,text,text,text) to service_role;

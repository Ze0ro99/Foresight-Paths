-- CISA KEV cache (service_role only; zero anon/authenticated read leaks) & Testnet workbench run logs

create table if not exists public.cisa_kev_items (
  cve_id text primary key,
  vendor_project text not null,
  product text not null,
  vulnerability_name text not null,
  date_added date not null,
  short_description text not null default '',
  required_action text not null default '',
  due_date date,
  known_ransomware_campaign_use text not null default 'Unknown',
  synced_at timestamptz not null default now()
);

alter table public.cisa_kev_items enable row level security;

drop policy if exists "cisa_kev_service_role_only" on public.cisa_kev_items;
create policy "cisa_kev_service_role_only"
  on public.cisa_kev_items
  for all
  to service_role
  using (true)
  with check (true);

revoke all on public.cisa_kev_items from anon, authenticated;
grant select, insert, update, delete on public.cisa_kev_items to service_role;

create table if not exists public.agent_sandbox_runs (
  run_id text primary key,
  asset_slug text not null,
  asset_kind text not null check (asset_kind in ('mcp_agent', 'pirc2_contract', 'subscription_pack')),
  target_context text not null,
  route_selected text not null,
  price_pi numeric(18, 7) not null check (price_pi > 0),
  horizon_ledger text,
  execution_mode text not null,
  created_at timestamptz not null default now()
);

alter table public.agent_sandbox_runs enable row level security;

drop policy if exists "sandbox_runs_service_role_all" on public.agent_sandbox_runs;
create policy "sandbox_runs_service_role_all"
  on public.agent_sandbox_runs
  for all
  to service_role
  using (true)
  with check (true);

drop policy if exists "sandbox_runs_public_read" on public.agent_sandbox_runs;
create policy "sandbox_runs_public_read"
  on public.agent_sandbox_runs
  for select
  to anon, authenticated
  using (true);

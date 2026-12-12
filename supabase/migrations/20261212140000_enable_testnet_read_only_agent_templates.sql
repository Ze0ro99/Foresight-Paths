-- Enable only reviewed, credential-free Testnet demo/prototype agents.
-- Apply exclusively to the isolated Pi Testnet Supabase project.
begin;

update public.agent_templates
set testnet_enabled = true,
    updated_at = now()
where template_key in (
  'cyber-threat-watch',
  'global-disaster-watch',
  'news-source-verifier',
  'pi-testnet-observer'
)
  and capability_level in ('prototype', 'demo')
  and requires_external_credentials = false
  and mainnet_enabled = false
  and testnet_enabled = false;

-- Fail closed if the reviewed catalog changed unexpectedly.
do $$
declare
  enabled_count integer;
  mainnet_enabled_count integer;
begin
  select count(*) into enabled_count
  from public.agent_templates
  where template_key in (
    'cyber-threat-watch',
    'global-disaster-watch',
    'news-source-verifier',
    'pi-testnet-observer'
  )
  and testnet_enabled = true;

  select count(*) into mainnet_enabled_count
  from public.agent_templates
  where template_key in (
    'cyber-threat-watch',
    'global-disaster-watch',
    'news-source-verifier',
    'pi-testnet-observer'
  )
  and mainnet_enabled = true;

  if enabled_count <> 4 or mainnet_enabled_count <> 0 then
    raise exception 'TESTNET_AGENT_CATALOG_GUARD_FAILED: enabled=%, mainnet_enabled=%',
      enabled_count, mainnet_enabled_count;
  end if;
end $$;

commit;

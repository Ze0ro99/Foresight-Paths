import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const migration = readFileSync(
  new URL('../supabase/migrations/20261219040000_restrict_public_catalog_and_community_rpc.sql', import.meta.url),
  'utf8',
);

test('public catalog objects retain read access without client write grants', () => {
  for (const object of ['agent_catalog_templates', 'agent_catalog_counts']) {
    const escaped = object.replace(/[.*+?^_{|}()[\]\\]/g, '\\$&');
    assert.match(
      migration,
      new RegExp('revoke all privileges on table public\\.' + escaped + '\\s+from anon, authenticated', 'i'),
    );
    assert.match(
      migration,
      new RegExp('grant select on table public\\.' + escaped + '\\s+to anon, authenticated', 'i'),
    );
  }
});

test('Community moderator helpers cannot be invoked by anonymous callers', () => {
  for (const signature of [
    'community_is_moderator\\(\\)',
    'community_moderate_message\\(uuid, text, text\\)',
  ]) {
    assert.match(migration, new RegExp('revoke all privileges on function public\\.' + signature + '\\s+from public, anon', 'i'));
    assert.match(migration, new RegExp('grant execute on function public\\.' + signature + '\\s+to authenticated, service_role', 'i'));
  }
});

test('permission hardening does not mutate data or enable financial actions', () => {
  assert.doesNotMatch(migration, /drop table|truncate|delete\\s+from|update\\s+public|insert\\s+into|enable.*payment|enable.*payout/i);
});

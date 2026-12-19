import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { isExpectedSupabaseProjectUrl } from '../supabase/functions/_shared/project-boundary.mjs';

const TESTNET_HOST = 'mlrbbnjoczpfmbgewgrm.supabase.co';

test('Supabase project boundary accepts only the canonical HTTPS Testnet project origin', () => {
  assert.equal(isExpectedSupabaseProjectUrl('https://' + TESTNET_HOST, TESTNET_HOST), true);
  assert.equal(isExpectedSupabaseProjectUrl('https://' + TESTNET_HOST + '/', TESTNET_HOST), true);
  assert.equal(isExpectedSupabaseProjectUrl('http://' + TESTNET_HOST, TESTNET_HOST), false);
  assert.equal(isExpectedSupabaseProjectUrl('https://zbnhrfndkonltgvwsiev.supabase.co', TESTNET_HOST), false);
  assert.equal(isExpectedSupabaseProjectUrl('https://user:pass@' + TESTNET_HOST, TESTNET_HOST), false);
  assert.equal(isExpectedSupabaseProjectUrl('https://' + TESTNET_HOST + ':8443', TESTNET_HOST), false);
  assert.equal(isExpectedSupabaseProjectUrl('https://' + TESTNET_HOST + '/rest/v1', TESTNET_HOST), false);
  assert.equal(isExpectedSupabaseProjectUrl('https://' + TESTNET_HOST + '?redirect=other', TESTNET_HOST), false);
  assert.equal(isExpectedSupabaseProjectUrl('not a URL', TESTNET_HOST), false);
});

test('Testnet source-refresh functions are bound to Dev Supabase and hazard source is tracked', async () => {
  const news = await readFile(new URL('../supabase/functions/news-refresh/index.ts', import.meta.url), 'utf8');
  const hazard = await readFile(new URL('../supabase/functions/hazard-refresh/index.ts', import.meta.url), 'utf8');
  assert.match(news, /isExpectedSupabaseProjectUrl\(base, "mlrbbnjoczpfmbgewgrm\.supabase\.co"\)/);
  assert.match(hazard, /isExpectedSupabaseProjectUrl\(base, "mlrbbnjoczpfmbgewgrm\.supabase\.co"\)/);
  assert.match(hazard, /REFRESH_INTERVAL_SECONDS = 900/);
});

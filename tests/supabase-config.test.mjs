import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_FORESIGHT_SUPABASE_URL,
  deriveSupabaseUrlFromJwt,
  resolveSupabaseReadKey,
  resolveSupabaseServiceKey,
  resolveSupabaseUrl,
} from '../lib/supabase-config.mjs';
import { getPiGatewayReadiness } from '../lib/pi-readiness.mjs';

function makeSyntheticSupabaseJwt(ref) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({ iss: 'supabase', ref, role: 'service_role' })).toString('base64url');
  return `${header}.${payload}.synthetic_signature`;
}

test('resolveSupabaseUrl prefers explicit HTTPS URL and trims trailing slashes', () => {
  const url = resolveSupabaseUrl({
    NEXT_PUBLIC_SUPABASE_URL: 'https://customproject.supabase.co///',
    SUPABASE_SERVICE_ROLE_KEY: makeSyntheticSupabaseJwt('ignoredprojectref'),
  });
  assert.equal(url, 'https://customproject.supabase.co');
});

test('resolveSupabaseUrl derives URL from synthetic Supabase JWT payload when URL env is omitted', () => {
  const token = makeSyntheticSupabaseJwt('abcdefghij12345');
  assert.equal(deriveSupabaseUrlFromJwt(token), 'https://abcdefghij12345.supabase.co');
  assert.equal(resolveSupabaseUrl({ SUPABASE_SERVICE_ROLE_KEY: token }), 'https://abcdefghij12345.supabase.co');
});

test('resolveSupabaseUrl falls back to foresight-paths-dev URL for opaque non-JWT Supabase keys', () => {
  assert.equal(
    resolveSupabaseUrl({ SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_opaque_example_key' }),
    DEFAULT_FORESIGHT_SUPABASE_URL,
  );
  assert.equal(resolveSupabaseUrl({}), undefined);
  assert.equal(resolveSupabaseUrl({ SUPABASE_SERVICE_ROLE_KEY: 'YOUR_SUPABASE_SERVICE_ROLE_KEY' }), undefined);
});

test('resolveSupabaseReadKey prefers publishable key and falls back on server to service-role key', () => {
  assert.equal(
    resolveSupabaseReadKey({
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_public_key',
      SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_service_key',
    }),
    'sb_publishable_public_key',
  );
  assert.equal(
    resolveSupabaseReadKey({ SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_service_key' }),
    'sb_secret_service_key',
  );
  assert.equal(resolveSupabaseServiceKey({ SUPABASE_SERVICE_ROLE_KEY: 'YOUR_SUPABASE_SERVICE_ROLE_KEY' }), undefined);
});

test('getPiGatewayReadiness requires explicit Supabase URL and PI_NETWORK=Pi Testnet to enable Testnet ledger', () => {
  const missingUrl = getPiGatewayReadiness({
    PI_API_KEY: 'testnet-server-key',
    SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_opaque_example_key',
    PI_NETWORK: 'Pi Testnet',
    PI_SANDBOX_MODE: 'true',
    NEXT_PUBLIC_PI_SANDBOX_MODE: 'true',
    PI_PAYMENTS_ENABLED: 'true',
    PI_PAYMENT_INTENT_LEDGER_READY: 'true',
  });
  assert.equal(missingUrl.supabaseUrlConfigured, false);
  assert.equal(missingUrl.supabaseServiceRoleKeyConfigured, true);
  assert.equal(missingUrl.ledgerConfigured, false);
  assert.equal(missingUrl.paymentEnabled, false);
  assert.equal(missingUrl.status, 'awaiting_private_ledger_credentials');

  const ready = getPiGatewayReadiness({
    PI_API_KEY: 'testnet-server-key',
    SUPABASE_URL: DEFAULT_FORESIGHT_SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_opaque_example_key',
    PI_NETWORK: 'Pi Testnet',
    PI_SANDBOX_MODE: 'true',
    NEXT_PUBLIC_PI_SANDBOX_MODE: 'true',
    PI_PAYMENTS_ENABLED: 'true',
    PI_PAYMENT_INTENT_LEDGER_READY: 'true',
  });
  assert.equal(ready.supabaseUrlConfigured, true);
  assert.equal(ready.supabaseServiceRoleKeyConfigured, true);
  assert.equal(ready.ledgerConfigured, true);
  assert.equal(ready.paymentEnabled, true);
  assert.equal(ready.status, 'testnet_payment_release_enabled');
});

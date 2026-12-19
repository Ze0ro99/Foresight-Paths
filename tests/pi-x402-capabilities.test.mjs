import test from 'node:test';
import assert from 'node:assert/strict';
import {
  fetchX402SupportedKinds,
  isPiTestnetX402Environment,
  parseX402SupportedKinds,
  PI_X402_FACILITATOR_SUPPORTED_URL,
  resolvePiTestnetX402Readiness,
} from '../lib/pi-x402-capabilities.mjs';

const testnetEnv = {
  PI_NETWORK: 'Pi Testnet',
  PI_SANDBOX_MODE: 'false',
  NEXT_PUBLIC_PI_SANDBOX_MODE: 'false',
  PI_DIRECT_TESTNET_ENABLED: 'true',
};

test('capability discovery requires explicit, internally consistent Pi Testnet flags', () => {
  assert.equal(isPiTestnetX402Environment(testnetEnv), true);
  assert.equal(isPiTestnetX402Environment({ ...testnetEnv, PI_NETWORK: 'Pi Network' }), false);
  assert.equal(isPiTestnetX402Environment({ ...testnetEnv, PI_DIRECT_TESTNET_ENABLED: 'false' }), false);
  assert.equal(isPiTestnetX402Environment({ ...testnetEnv, NEXT_PUBLIC_PI_SANDBOX_MODE: 'true' }), false);
  assert.equal(isPiTestnetX402Environment({ ...testnetEnv, PI_NETWORK: 'unknown' }), false);
});

test('parses and minimizes the public x402 facilitator supported response', () => {
  const parsed = parseX402SupportedKinds({
    kinds: [
      { x402Version: 2, scheme: 'exact', network: 'stellar:testnet', extra: { signer: 'discarded' } },
      { x402Version: 2, scheme: 'exact', network: 'eip155:84532' },
      { x402Version: 1, scheme: 'exact', network: 'base-sepolia' },
      { x402Version: 2, scheme: 'exact', network: 'invalid network' },
      { x402Version: 3, scheme: 'exact', network: 'demo:fixture' },
    ],
    signers: { secretish: 'discarded' },
  });
  assert.deepEqual(parsed, [
    { x402Version: 2, scheme: 'exact', network: 'stellar:testnet' },
    { x402Version: 2, scheme: 'exact', network: 'eip155:84532' },
    { x402Version: 1, scheme: 'exact', network: 'base-sepolia' },
  ]);
  assert.equal(JSON.stringify(parsed).includes('discarded'), false);
});

test('missing Pi scheme/network/version never guesses a chain identifier or scheme', () => {
  const result = resolvePiTestnetX402Readiness({
    env: testnetEnv,
    supportedKinds: [{ x402Version: 2, scheme: 'exact', network: 'stellar:testnet' }],
    facilitatorReachable: true,
  });
  assert.equal(result.status, 'pi_scheme_not_configured');
  assert.equal(result.piSchemeConfigured, false);
  assert.equal(result.piNetworkIdentifier, null);
  assert.equal(result.scheme, null);
  assert.equal(result.x402Version, null);
  assert.equal(result.facilitatorAdvertisesExactPiScheme, null);
  assert.equal(result.paymentExecutionEnabled, false);
  assert.equal(result.verification, 'not_implemented');
  assert.equal(result.settlement, 'not_implemented');
});

test('Stellar Testnet is never treated as a Pi Testnet capability', () => {
  const result = resolvePiTestnetX402Readiness({
    env: { ...testnetEnv, PI_X402_TESTNET_NETWORK_ID: 'demo:fixture', PI_X402_TESTNET_SCHEME: 'demo-exact', PI_X402_TESTNET_VERSION: '2' },
    supportedKinds: [{ x402Version: 2, scheme: 'demo-exact', network: 'stellar:testnet' }],
    facilitatorReachable: true,
  });
  assert.equal(result.status, 'facilitator_does_not_advertise_configured_pi_scheme');
  assert.equal(result.facilitatorAdvertisesExactPiScheme, false);
});

test('only an exact network + scheme + version match is accepted as advertised capability', () => {
  const env = { ...testnetEnv, PI_X402_TESTNET_NETWORK_ID: 'demo:fixture', PI_X402_TESTNET_SCHEME: 'demo-exact', PI_X402_TESTNET_VERSION: '2' };
  const exact = resolvePiTestnetX402Readiness({
    env,
    supportedKinds: [{ x402Version: 2, scheme: 'demo-exact', network: 'demo:fixture' }],
    facilitatorReachable: true,
  });
  assert.equal(exact.status, 'scheme_advertised_payment_flow_not_implemented');
  assert.equal(exact.facilitatorAdvertisesExactPiScheme, true);
  assert.equal(exact.paymentExecutionEnabled, false);
  const wrongScheme = resolvePiTestnetX402Readiness({
    env,
    supportedKinds: [{ x402Version: 2, scheme: 'exact', network: 'demo:fixture' }],
    facilitatorReachable: true,
  });
  assert.equal(wrongScheme.facilitatorAdvertisesExactPiScheme, false);
});

test('version 1 uses its supported network identifier format without assuming CAIP-2', () => {
  const result = resolvePiTestnetX402Readiness({
    env: {
      ...testnetEnv,
      PI_X402_TESTNET_NETWORK_ID: 'pi-testnet-demo',
      PI_X402_TESTNET_SCHEME: 'pi-exact-demo',
      PI_X402_TESTNET_VERSION: '1',
    },
    supportedKinds: [{ x402Version: 1, scheme: 'pi-exact-demo', network: 'pi-testnet-demo' }],
    facilitatorReachable: true,
  });
  assert.equal(result.facilitatorAdvertisesExactPiScheme, true);
  assert.equal(result.paymentExecutionEnabled, false);
  assert.equal(result.status, 'scheme_advertised_payment_flow_not_implemented');
});

test('invalid or unsupported scheme configuration fails closed', () => {
  const result = resolvePiTestnetX402Readiness({
    env: { ...testnetEnv, PI_X402_TESTNET_NETWORK_ID: 'stellar:testnet', PI_X402_TESTNET_SCHEME: 'scheme with spaces', PI_X402_TESTNET_VERSION: '9' },
    supportedKinds: [{ x402Version: 2, scheme: 'exact', network: 'stellar:testnet' }],
    facilitatorReachable: true,
  });
  assert.equal(result.status, 'pi_scheme_configuration_invalid');
  assert.equal(result.piSchemeConfigured, false);
  assert.equal(result.facilitatorAdvertisesExactPiScheme, null);
});

test('facilitator discovery is fixed-origin, read-only, bounded and fail-closed', async () => {
  let requestedUrl = '';
  let requestedInit;
  const supported = { kinds: [{ x402Version: 2, scheme: 'exact', network: 'stellar:testnet' }] };
  const ok = await fetchX402SupportedKinds(async (url, init) => {
    requestedUrl = url;
    requestedInit = init;
    return new Response(JSON.stringify(supported), { status: 200 });
  });
  assert.equal(requestedUrl, PI_X402_FACILITATOR_SUPPORTED_URL);
  assert.equal(requestedInit.method, 'GET');
  assert.deepEqual(requestedInit.headers, { Accept: 'application/json' });
  assert.equal(ok.ok, true);
  assert.deepEqual(ok.kinds, [{ x402Version: 2, scheme: 'exact', network: 'stellar:testnet' }]);
  const unavailable = await fetchX402SupportedKinds(async () => { throw new Error('offline'); });
  assert.equal(unavailable.ok, false);
  assert.equal(unavailable.reason, 'facilitator_unavailable');
  const invalid = await fetchX402SupportedKinds(async () => new Response('not-json', { status: 200 }));
  assert.equal(invalid.ok, false);
  assert.equal(invalid.reason, 'facilitator_invalid_json');
});

test('route exposes GET-only discovery and has no verification or settlement handler', async () => {
  const { readFile } = await import('node:fs/promises');
  const route = await readFile(new URL('../app/api/x402/pi-testnet/route.ts', import.meta.url), 'utf8');
  const helper = await readFile(new URL('../lib/pi-x402-capabilities.mjs', import.meta.url), 'utf8');
  assert.match(route, /export async function GET/);
  assert.doesNotMatch(route, /export async function POST/);
  assert.match(route, /fetchX402SupportedKinds/);
  assert.match(route, /resolvePiTestnetX402Readiness/);
  assert.match(helper, /paymentExecutionEnabled: false/);
  assert.match(helper, /verification: 'not_implemented'/);
  assert.match(helper, /settlement: 'not_implemented'/);
  assert.doesNotMatch(route + helper, /PI_API_KEY|payment_approve|payment_complete|\/verify|\/settle/);
});

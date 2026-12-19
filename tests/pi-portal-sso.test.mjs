import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, randomUUID, createPublicKey, verify as cryptoVerify } from 'node:crypto';
import {
  PI_PORTAL_SSO_ISSUER,
  PI_PORTAL_SSO_CLIENTS,
  getPiPortalSsoClient,
  isPiTestnetSsoRuntime,
  isPiPortalSsoEnabled,
  isValidPortalSsoState,
  isValidPortalSsoCode,
  isValidPiWalletAddress,
  createPortalSsoCode,
  hashPortalSsoValue,
  constantTimeSecretMatch,
  isValidPiSessionId,
  signPiPortalSsoAssertion,
  verifyPiPortalSsoAssertion,
} from '../lib/pi-portal-sso.mjs';

const runtime = {
  PI_NETWORK: 'Pi Testnet',
  PI_DIRECT_TESTNET_ENABLED: 'true',
  PI_SANDBOX_MODE: 'false',
  NEXT_PUBLIC_PI_SANDBOX_MODE: 'false',
};
const client = PI_PORTAL_SSO_CLIENTS['pfo-wallet-testnet'];
const clientSecret = 'testnet-only-client-secret-value-123456789';
const walletAddress = 'G' + 'A'.repeat(55);

test('Testnet SSO runtime requires explicit direct Testnet and disabled Sandbox flags', () => {
  assert.equal(isPiTestnetSsoRuntime(runtime), true);
  assert.equal(isPiPortalSsoEnabled(runtime), false);
  assert.equal(isPiPortalSsoEnabled({ ...runtime, PI_PORTAL_SSO_ENABLED: 'true' }), true);
  assert.equal(isPiTestnetSsoRuntime({ ...runtime, PI_NETWORK: 'Pi Network' }), false);
  assert.equal(isPiTestnetSsoRuntime({ ...runtime, PI_DIRECT_TESTNET_ENABLED: 'false' }), false);
  assert.equal(isPiTestnetSsoRuntime({ ...runtime, PI_SANDBOX_MODE: 'true' }), false);
  assert.equal(isPiTestnetSsoRuntime({ ...runtime, NEXT_PUBLIC_PI_SANDBOX_MODE: 'true' }), false);
});

test('the portal registry is exact-origin, Testnet-only and not user-extensible', () => {
  const registered = getPiPortalSsoClient('pfo-wallet-testnet', runtime);
  assert.equal(registered.clientId, 'pfo-wallet-testnet');
  assert.equal(registered.origin, 'https://pfo-wallet-testnet-portal.vercel.app');
  assert.equal(registered.network, 'testnet');
  assert.equal(getPiPortalSsoClient('unknown-portal', runtime), null);
  assert.equal(getPiPortalSsoClient('pfo-wallet-testnet', { ...runtime, PI_NETWORK: 'Pi Network' }), null);
  assert.equal(Object.isFrozen(PI_PORTAL_SSO_CLIENTS), true);
});

test('handoff state, code and Pi wallet address validators are strict', () => {
  const code = createPortalSsoCode();
  assert.equal(isValidPortalSsoCode(code), true);
  assert.equal(isValidPortalSsoCode(code + '?x'), false);
  assert.equal(isValidPortalSsoState('S'.repeat(32)), true);
  assert.equal(isValidPortalSsoState('short'), false);
  assert.equal(isValidPiWalletAddress(walletAddress), true);
  assert.equal(isValidPiWalletAddress('G-bad'), false);
  assert.equal(hashPortalSsoValue('handoff-value').length, 64);
  assert.throws(() => hashPortalSsoValue(''));
});

test('portal credentials are compared in constant time after a length check', () => {
  assert.equal(constantTimeSecretMatch(clientSecret, clientSecret), true);
  assert.equal(constantTimeSecretMatch(clientSecret, 'different-client-secret-123456789'), false);
  assert.equal(constantTimeSecretMatch('short', clientSecret), false);
  assert.equal(constantTimeSecretMatch(clientSecret, ''), false);
});

test('Ed25519 assertion is signed for the exact Testnet portal audience', () => {
  const { privateKey, publicKey } = generateKeyPairSync('ed25519');
  const now = 1_800_000_000_000;
  const session = {
    session_id: randomUUID(),
    pi_uid: 'pi-testnet-verified-uid',
    username: 'pioneer',
    wallet_address: walletAddress,
    portal_expires_at: new Date(now + 15 * 60_000).toISOString(),
    session_expires_at: new Date(now + 24 * 60 * 60_000).toISOString(),
  };
  const portalSessionId = randomUUID();
  const token = signPiPortalSsoAssertion({
    client,
    session,
    portalSessionId,
    privateKeyPem: privateKey.export({ type: 'pkcs8', format: 'pem' }),
    now,
  });
  const [encodedHeader, encodedPayload, encodedSignature] = token.split('.');
  const header = JSON.parse(Buffer.from(encodedHeader, 'base64url').toString('utf8'));
  const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
  const signature = Buffer.from(encodedSignature, 'base64url');
  assert.equal(header.alg, 'EdDSA');
  assert.equal(header.typ, 'JWT');
  assert.equal(header.kid, 'pi-testnet-portal-sso-1');
  assert.equal(payload.iss, PI_PORTAL_SSO_ISSUER);
  assert.equal(payload.aud, client.clientId);
  assert.equal(payload.network, 'testnet');
  assert.equal(payload.exp - payload.iat, 60);
  assert.match(payload.psid, /^[0-9a-f-]{36}$/i);
  assert.equal(payload.wallet_address, walletAddress);
  assert.equal(isValidPiSessionId(payload.psid), true);
  assert.equal(isValidPiSessionId(payload.jti), true);
  assert.equal(isValidPiWalletAddress(payload.wallet_address), true);
  assert.equal(typeof payload.sub === 'string' && payload.sub.trim().length > 0 && payload.sub.length <= 256, true);
  assert.equal(typeof payload.username === 'string' && payload.username.trim().length > 0 && payload.username.length <= 64, true);
  assert.equal(typeof payload.scope === 'object' && Array.isArray(payload.scope), true);
  assert.deepEqual(payload.scope, ['username', 'wallet_address']);
  assert.equal(signature.length, 64);
  const publicKeyPem = publicKey.export({ type: 'spki', format: 'pem' });
  assert.equal(cryptoVerify(null, Buffer.from(encodedHeader + '.' + encodedPayload), publicKey, signature), true);
  assert.equal(cryptoVerify(null, Buffer.from(encodedHeader + '.' + encodedPayload), createPublicKey(publicKeyPem), signature), true);
  assert.equal(isValidPiSessionId(payload.psid), true);
  assert.equal(isValidPiSessionId(payload.jti), true);
  assert.equal(/^G[A-Z2-7]{55}$/.test(payload.wallet_address), true);
  assert.equal(Number.isSafeInteger(payload.iat), true);
  assert.equal(Number.isSafeInteger(payload.exp), true);
  assert.equal(payload.iat <= Math.floor((now + 1000) / 1000) + 30, true);
  assert.equal(payload.exp > Math.floor((now + 1000) / 1000), true);
  assert.equal(payload.exp - payload.iat <= 60, true);

  const verified = verifyPiPortalSsoAssertion(token, {
    publicKeyPem,
    expectedClientId: client.clientId,
    expectedIssuer: PI_PORTAL_SSO_ISSUER,
    now: now + 1000,
  });
  assert.equal(verified.uid, session.pi_uid);
  assert.equal(verified.portalSessionId, portalSessionId);
  assert.equal(verified.audience, client.clientId);
  assert.equal(verified.issuer, PI_PORTAL_SSO_ISSUER);
  assert.equal(verified.network, 'testnet');
  assert.deepEqual(verified.scopes, ['username', 'wallet_address']);
  assert.equal(verified.walletAddress, walletAddress);
});

test('assertions reject wrong issuer, wrong audience, tampering and expiry', () => {
  const { privateKey, publicKey } = generateKeyPairSync('ed25519');
  const now = 1_800_000_000_000;
  const token = signPiPortalSsoAssertion({
    client,
    session: {
      session_id: randomUUID(),
      pi_uid: 'verified-pi-uid',
      username: 'pioneer',
      wallet_address: walletAddress,
      portal_expires_at: new Date(now + 60_000).toISOString(),
      session_expires_at: new Date(now + 120_000).toISOString(),
    },
    portalSessionId: randomUUID(),
    privateKeyPem: privateKey.export({ type: 'pkcs8', format: 'pem' }),
    now,
  });
  const publicKeyPem = publicKey.export({ type: 'spki', format: 'pem' });
  assert.equal(verifyPiPortalSsoAssertion(token, {
    publicKeyPem, expectedClientId: 'wrong-client', now: now + 1000,
  }), null);
  assert.equal(verifyPiPortalSsoAssertion(token, {
    publicKeyPem, expectedClientId: client.clientId, expectedIssuer: 'https://wrong.example', now: now + 1000,
  }), null);
  const tokenParts = token.split('.');
  tokenParts[2] = (tokenParts[2][0] === 'A' ? 'B' : 'A') + tokenParts[2].slice(1);
  assert.equal(verifyPiPortalSsoAssertion(tokenParts.join('.'), {
    publicKeyPem, expectedClientId: client.clientId, now: now + 1000,
  }), null);
  assert.equal(verifyPiPortalSsoAssertion(token, {
    publicKeyPem, expectedClientId: client.clientId, now: now + 61_000,
  }), null);
});

test('host SSO routes are disabled unless the explicit Testnet release flag is set', async () => {
  const { readFile } = await import('node:fs/promises');
  const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');
  const start = await read('../app/api/portals/sso/start/route.ts');
  const authorize = await read('../app/portals/sso/authorize/route.ts');
  const redeem = await read('../app/api/portals/sso/redeem/route.ts');
  const introspect = await read('../app/api/portals/sso/introspect/route.ts');
  for (const source of [start, authorize, redeem, introspect]) {
    assert.match(source, /isPiPortalSsoEnabled\(process\.env\)/);
    assert.match(source, /Cache-Control/);
  }
  assert.match(start, /hashPortalSsoValue\(code\)/);
  assert.match(redeem, /pi_portal_sso_redeem_handoff/);
  assert.match(introspect, /pi_portal_sso_introspect_portal_session/);
  assert.doesNotMatch(authorize, /[?&](?:accessToken|assertion|wallet_address)=/);
  assert.doesNotMatch(start, /JSON\.stringify\(\{[^}]*accessToken/);
});

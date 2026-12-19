import test from 'node:test';
import assert from 'node:assert/strict';
import {
  openPiAppStudioSession,
  sealPiAppStudioSession,
  PI_APP_SESSION_TTL_SECONDS,
} from '../lib/pi-appstudio-session.mjs';

const secret = 'test-only-session-secret-long-enough-for-aes-gcm';

test('encrypts the App Studio session and restores App Studio identity', () => {
  const identity = {
    sessionToken: 'appstudio-sensitive-session-token',
    user: { uid: 'appstudio-uid', username: 'appstudio-user' },
  };
  const now = 1_800_000_000_000;
  const cookie = sealPiAppStudioSession(identity, secret, now);
  assert.equal(cookie.includes(identity.sessionToken), false);
  assert.equal(cookie.includes(identity.user.uid), false);

  const restored = openPiAppStudioSession(cookie, secret, now + 100_000);
  assert.deepEqual(
    { uid: restored.uid, username: restored.username, sessionToken: restored.sessionToken },
    { uid: 'appstudio-uid', username: 'appstudio-user', sessionToken: 'appstudio-sensitive-session-token' },
  );
});

test('rejects tampered, expired, and wrongly keyed session cookies', () => {
  const now = 1_800_000_000_000;
  const cookie = sealPiAppStudioSession({
    sessionToken: 'appstudio-token',
    user: { uid: 'uid', username: 'username' },
  }, secret, now);

  assert.equal(openPiAppStudioSession(cookie + 'x', secret, now + 100_000), null);
  assert.equal(openPiAppStudioSession(cookie, 'another-long-session-secret-value-0000', now + 100_000), null);
  assert.equal(openPiAppStudioSession(cookie, secret, now + (PI_APP_SESSION_TTL_SECONDS + 1) * 1000), null);
});

test('rejects weak secrets and incomplete App Studio identity', () => {
  assert.throws(() => sealPiAppStudioSession({
    sessionToken: 'token',
    user: { uid: 'uid', username: 'name' },
  }, 'short'));
  assert.throws(() => sealPiAppStudioSession({
    sessionToken: 'token',
    user: { uid: '', username: 'name' },
  }, secret));
});

test('supports a one-hour OAuth session lifetime', () => {
  const now = 1_800_000_000_000;
  const cookie = sealPiAppStudioSession({
    sessionToken: 'oauth-access-token',
    user: { uid: 'oauth-uid', username: 'oauth-user' },
  }, secret, now, 3600);

  assert.ok(openPiAppStudioSession(cookie, secret, now + 3599_000));
  assert.equal(openPiAppStudioSession(cookie, secret, now + 3600_000), null);
});


test('v2 sessions persist a server-minted sid and only a Pi-verified public wallet address', () => {
  const now = 1_800_000_000_000;
  const identity = {
    sessionToken: 'appstudio-sensitive-session-token',
    sessionId: '123e4567-e89b-42d3-a456-426614174000',
    user: {
      uid: 'appstudio-uid',
      username: 'appstudio-user',
      walletAddress: 'GABCDEFGHIJKLMNOPQRSTUVWXYZ234567ABCDEFGHIJKLMNOPQRSTUVW',
    },
  };
  const cookie = sealPiAppStudioSession(identity, secret, now);
  assert.equal(cookie.split('.')[0], 'v2');
  assert.equal(cookie.includes(identity.sessionToken), false);
  assert.equal(cookie.includes(identity.user.walletAddress), false);
  assert.deepEqual(openPiAppStudioSession(cookie, secret, now + 1000), {
    sessionToken: identity.sessionToken,
    uid: identity.user.uid,
    username: identity.user.username,
    expiresAt: Math.floor(now / 1000) + PI_APP_SESSION_TTL_SECONDS,
    sessionId: identity.sessionId,
    walletAddress: identity.user.walletAddress,
  });
});

test('v2 session cookies reject malformed session identifiers and wallet addresses', () => {
  assert.throws(() => sealPiAppStudioSession({
    sessionToken: 'token',
    sessionId: 'not-a-uuid',
    user: { uid: 'uid', username: 'name' },
  }, secret));
  assert.throws(() => sealPiAppStudioSession({
    sessionToken: 'token',
    sessionId: '123e4567-e89b-42d3-a456-426614174000',
    user: { uid: 'uid', username: 'name', walletAddress: 'G-not-a-public-key' },
  }, secret));
});

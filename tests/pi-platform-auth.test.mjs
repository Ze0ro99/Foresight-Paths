import test from 'node:test';
import assert from 'node:assert/strict';
import {
  exchangePiAccessToken,
  PiAppStudioAuthError,
  verifyPiAccessToken,
  PI_PLATFORM_API_BASE,
} from '../lib/pi-appstudio-auth.mjs';

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

test('verifies Pi access tokens against the official Platform API /v2/me endpoint', async () => {
  let capturedUrl = '';
  let capturedAuthorization = '';
  const user = await verifyPiAccessToken('valid-pi-access-token', async (url, init) => {
    capturedUrl = String(url);
    capturedAuthorization = init.headers.Authorization;
    return jsonResponse({ uid: 'pi-user-123', username: 'pioneer' });
  });
  assert.equal(capturedUrl, PI_PLATFORM_API_BASE + '/me');
  assert.equal(capturedAuthorization, 'Bearer valid-pi-access-token');
  assert.deepEqual(user, { uid: 'pi-user-123', username: 'pioneer' });
});

test('rejects missing or oversized Pi access tokens before making a network request', async () => {
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    return jsonResponse({ uid: 'x', username: 'y' });
  };
  await assert.rejects(() => verifyPiAccessToken(' ' , fetchImpl), (error) => {
    assert.ok(error instanceof PiAppStudioAuthError);
    assert.equal(error.status, 400);
    return true;
  });
  await assert.rejects(() => verifyPiAccessToken('x'.repeat(8193), fetchImpl), (error) => {
    assert.equal(error.status, 400);
    return true;
  });
  assert.equal(calls, 0);
});

test('maps invalid or revoked Pi access tokens to an authentication error', async () => {
  await assert.rejects(
    () => verifyPiAccessToken('expired-token', async () => jsonResponse({ error: 'unauthorized' }, 401)),
    (error) => error instanceof PiAppStudioAuthError && error.status === 401,
  );
});

test('fails closed on a malformed Pi Platform identity response', async () => {
  await assert.rejects(
    () => verifyPiAccessToken('valid-token', async () => jsonResponse({ uid: 'pi-user-123' })),
    (error) => error instanceof PiAppStudioAuthError && error.status === 502,
  );
});

test('reports upstream Pi identity outages without trusting the caller', async () => {
  await assert.rejects(
    () => verifyPiAccessToken('valid-token', async () => { throw new Error('network'); }),
    (error) => error instanceof PiAppStudioAuthError && error.status === 503,
  );
});

test('App Studio token exchange still submits only the Pi access token', async () => {
  let requestBody = null;
  const result = await exchangePiAccessToken('valid-pi-access-token', async (_url, init) => {
    requestBody = JSON.parse(init.body);
    return jsonResponse({
      sessionToken: 'app-studio-session-token',
      user: { uid: 'pi-user-123', username: 'pioneer' },
    });
  });
  assert.deepEqual(requestBody, { accessToken: 'valid-pi-access-token' });
  assert.deepEqual(result.user, { uid: 'pi-user-123', username: 'pioneer' });
});

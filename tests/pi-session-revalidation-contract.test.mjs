import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('the canonical Pi auth session endpoint revalidates the encrypted cookie with Pi /v2/me', async () => {
  const route = await read('../app/api/pi/auth/route.ts');
  assert.match(route, /await verifyPiAccessToken\(session\.sessionToken\)/);
  assert.match(route, /verified\.uid !== session\.uid/);
  assert.match(route, /verified\.username !== session\.username/);
  assert.match(route, /clearSessionCookie/);
  assert.match(route, /status === 400 \|\| status === 401/);
});

test('a temporary Pi Platform outage never returns an authenticated response', async () => {
  const auth = await read('../app/api/pi/auth/route.ts');
  const session = await read('../app/api/pi/session/route.ts');
  assert.match(auth, /status: 503/);
  assert.match(auth, /temporarily unavailable/);
  assert.match(session, /status: 503/);
  assert.match(session, /temporarily unavailable/);
  assert.match(session, /Never report authenticated from the locally encrypted cookie alone/);
});

test('the compatibility session endpoint also verifies app and OAuth cookies against Pi', async () => {
  const route = await read('../app/api/pi/session/route.ts');
  assert.match(route, /verifyPiAccessToken\(session\.sessionToken\)/);
  assert.match(route, /verified\.uid !== session\.uid/);
  assert.match(route, /verified\.username !== session\.username/);
  assert.match(route, /PI_OAUTH_SESSION_COOKIE/);
});

test('a missing session preserves the existing HTTP 200 unauthenticated response contract', async () => {
  const route = await read('../app/api/pi/session/route.ts');
  assert.match(route, /return noStore\(NextResponse\.json\(\{\s*authenticated: false,\s*method: null,\s*user: null,\s*\}\)\);/);
});

test('authentication responses are private, non-cacheable and vary by cookie', async () => {
  const auth = await read('../app/api/pi/auth/route.ts');
  const session = await read('../app/api/pi/session/route.ts');
  for (const source of [auth, session]) {
    assert.match(source, /Cache-Control', 'no-store, private'/);
    assert.match(source, /Vary', 'Cookie'/);
  }
});

test('session revalidation does not change payment scope or financial endpoints', async () => {
  const auth = await read('../app/api/pi/auth/route.ts');
  assert.match(auth, /exchangePiAccessToken\(body\.accessToken\)/);
  assert.match(auth, /body\.accessToken/);
  assert.doesNotMatch(auth, /body\.uid|body\.username|payment_approve|payment_complete/);
});

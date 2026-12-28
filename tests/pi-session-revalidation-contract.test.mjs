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


test('global Pi sign-out is not reported locally until host and legacy OAuth cookies are revoked', async () => {
  const provider = await read('../components/PiSessionProvider.tsx');
  assert.match(provider, /authResult\?\.globalLogout === false/);
  assert.match(provider, /if \(!authResponse\.ok \|\| authResult\?\.globalLogout === false\)/);
  assert.match(provider, /if \(!oauthResponse\.ok\)/);
  assert.match(provider, /catch \(err\)[\s\S]*setError/);
  assert.ok(provider.indexOf('if (!oauthResponse.ok)') < provider.indexOf('clearSession();'));
});

test('Testnet SSO logout centrally revokes an OAuth cookie that has already been migrated', async () => {
  const route = await read('../app/api/pi/oauth-auth/route.ts');
  assert.match(route, /isPiPortalSsoEnabled\(process\.env\)/);
  assert.match(route, /revokePiPortalSsoSession\(session\.sessionId\)/);
  assert.match(route, /globalLogout: false/);
  assert.ok(route.indexOf('revokePiPortalSsoSession') < route.indexOf("response.cookies.set(PI_OAUTH_SESSION_COOKIE, '',"));
});

test('legacy OAuth sessions are migrated into centrally revocable unified host cookies', async () => {
  const route = await read('../app/api/pi/session/route.ts');
  assert.match(route, /sessionId \|\|= randomUUID\(\)/);
  assert.match(route, /registerPiPortalSsoSession/);
  assert.match(route, /sealPiAppStudioSession\(/);
  assert.match(route, /response\.cookies\.set\(PI_APP_SESSION_COOKIE/);
  assert.match(route, /clearCookie\(response, PI_OAUTH_SESSION_COOKIE\)/);
});


test('Pi account re-authentication preserves the SID for the same Pioneer', async () => {
  const route = await read('../app/api/pi/auth/route.ts');
  assert.match(route, /const previousSession = openPiAppStudioSession/);
  assert.match(route, /previousPiUser\?\.uid === platformUser\.uid/);
  assert.match(route, /sessionId = previousSession\.sessionId/);
  assert.match(route, /sessionExpiresAt = previousSession\.expiresAt/);
});

test('switching Pi accounts revokes the previous canonical session before registering a new one', async () => {
  const route = await read('../app/api/pi/auth/route.ts');
  const postAt = route.indexOf('export async function POST(req: NextRequest)');
  const revokeAt = route.indexOf('await revokePiPortalSsoSession(previousSession.sessionId)', postAt);
  const registerAt = route.indexOf('registerPiPortalSsoSession({', postAt);
  assert.ok(postAt >= 0);
  assert.ok(revokeAt > postAt);
  assert.ok(registerAt > revokeAt);
  assert.match(route, /The existing Pi session must be verified before switching accounts/);
});

test('a revoked or expired prior SID is not re-used for a fresh Pi login', async () => {
  const route = await read('../app/api/pi/auth/route.ts');
  assert.match(route, /await isPiPortalSsoSessionActive\(previousSession\.sessionId\)/);
  assert.match(route, /await revokePiPortalSsoSession\(previousSession\.sessionId\)/);
  assert.match(route, /let sessionId = randomUUID\(\)/);
});


test('a Pi-rejected canonical host cookie revokes its child portal sessions before clearing', async () => {
  const route = await read('../app/api/pi/auth/route.ts');
  assert.match(route, /isPiPortalSsoEnabled\(process\.env\) && session\.sessionId/);
  assert.match(route, /await revokePiPortalSsoSession\(session\.sessionId\)/);
  assert.match(route, /central portal revocation is temporarily unavailable/);
  assert.ok(route.indexOf('await revokePiPortalSsoSession(session.sessionId)')
    < route.indexOf('return clearSessionCookie', route.indexOf('await revokePiPortalSsoSession(session.sessionId)')));
});

test('legacy App Studio and OAuth session reads also revoke centrally when Pi rejects the token', async () => {
  const route = await read('../app/api/pi/session/route.ts');
  assert.match(route, /isPiPortalSsoEnabled\(process\.env\) && session\.sessionId/);
  assert.match(route, /await revokePiPortalSsoSession\(session\.sessionId\)/);
  assert.match(route, /central portal revocation is temporarily unavailable/);
  assert.ok(route.indexOf('await revokePiPortalSsoSession(session.sessionId)')
    < route.indexOf('return clearCookie', route.indexOf('await revokePiPortalSsoSession(session.sessionId)')));
});


test('OAuth cookies always consolidate into the canonical host cookie when central SSO is disabled', async () => {
  const route = await read('../app/api/pi/session/route.ts');
  assert.match(route, /if \(!ssoEnabled && cookieName === PI_OAUTH_SESSION_COOKIE\)/);
  assert.match(route, /response\.cookies\.set\(PI_APP_SESSION_COOKIE, cookieValue/);
  assert.match(route, /clearCookie\(response, PI_OAUTH_SESSION_COOKIE\)/);
});

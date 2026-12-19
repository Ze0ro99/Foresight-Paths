import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('the shared browser session exposes identity only and removes the legacy token snapshot', async () => {
  const provider = await read('../components/PiSessionProvider.tsx');
  assert.doesNotMatch(provider, /setAccessToken|accessToken:\s*string\s*\|\s*null|sessionStorage\.setItem|localStorage/);
  assert.match(provider, /sessionStorage\.removeItem\('foresight_pi_unified_session_v1'\)/);
  assert.match(provider, /credentials:\s*'same-origin'/);
  assert.match(provider, /setAuthenticatedSession\(\{ user: authData\.user, authMethod: 'appstudio' \}\)/);
  assert.doesNotMatch(provider, /api\/pi\/verify|fallbackUser|Pi Pioneer/);
});

test('the shared server helper verifies the sealed session and enforces Testnet SSO revocation', async () => {
  const helper = await read('../lib/pi-cookie-session.ts');
  assert.match(helper, /openPiAppStudioSession\(cookieValue, secret\)/);
  assert.match(helper, /verifyPiAccessToken\(stored\.sessionToken\)/);
  assert.match(helper, /identity\.uid !== stored\.uid/);
  assert.match(helper, /identity\.username !== stored\.username/);
  assert.match(helper, /isPiPortalSsoEnabled\(process\.env\)/);
  assert.match(helper, /isPiPortalSsoSessionActive\(stored\.sessionId\)/);
  assert.match(helper, /origin === request\.nextUrl\.origin/);
  assert.match(helper, /status: 503/);
  assert.doesNotMatch(helper, /NextResponse\.json|console\.log/);
});

test('private workbench uses the host cookie and keeps the Pi token server-side', async () => {
  const route = await read('../app/api/agents/workbench/route.ts');
  const cloud = await read('../components/CloudAgentView.tsx');
  const marketplace = await read('../components/AgentMarketplacePanel.tsx');
  assert.match(route, /isSameOriginRequest\(request\)/);
  assert.match(route, /getVerifiedPiCookieSession\(request\)/);
  assert.match(route, /serverAccessToken/);
  assert.doesNotMatch(route, /request\.headers\.get\(["']authorization["']\)/i);
  assert.doesNotMatch(cloud, /setAccessToken|setUsername|Authorization\s*:/);
  assert.doesNotMatch(marketplace, /accessToken|Authorization\s*:|\btoken\b/);
});

test('the Link Analyzer keeps its durable quota while using cookie-based Pi identity', async () => {
  const route = await read('../app/api/links/analyze/route.ts');
  const panel = await read('../components/LinkScannerPanel.tsx');
  assert.match(route, /isSameOriginRequest\(request\)/);
  assert.match(route, /getVerifiedPiCookieSession\(request\)/);
  assert.match(route, /consumeInspectionSlot\(uid\)/);
  assert.doesNotMatch(route, /request\.headers\.get\(['"]authorization['"]\)/i);
  assert.doesNotMatch(panel, /accessToken|Authorization\s*:/);
  assert.match(panel, /credentials:\s*'same-origin'/);
});

test('governance votes use the verified host cookie and remain UID-bound', async () => {
  const route = await read('../app/api/governance/route.ts');
  const panel = await read('../components/GovernanceMonitorPanel.tsx');
  assert.match(route, /action === 'pioneer_vote'[\s\S]*?getVerifiedPiCookieSession/);
  assert.match(route, /p_user_uid:\s*user\.uid/);
  assert.doesNotMatch(panel, /window\.Pi\.authenticate|Authorization\s*:/);
  assert.match(panel, /credentials:\s*'same-origin'/);
});

test('diagnostics and Pi sign-in panels use one shared username authentication path', async () => {
  const gateway = await read('../components/ProtocolGatewayView.tsx');
  const panel = await read('../components/PiAppStudioSignInPanel.tsx');
  const dock = await read('../components/PiAppStudioSignIn.tsx');
  assert.doesNotMatch(gateway, /window\.Pi\.authenticate|accessToken:\s*auth\.accessToken/);
  assert.match(gateway, /fetch\('\/api\/pi\/session'/);
  assert.doesNotMatch(panel, /window\.Pi\.authenticate|accessToken:\s*auth\.accessToken/);
  assert.match(panel, /signInWithPiBrowser/);
  assert.doesNotMatch(dock, /accessToken:\s*auth\.accessToken|accessToken,\s*authMethod/);
  assert.match(dock, /signInWithPiBrowser/);
});

test('OAuth tokens are removed from the URL before server exchange and are not persisted in shared context', async () => {
  const dock = await read('../components/PiAppStudioSignIn.tsx');
  const provider = await read('../components/PiSessionProvider.tsx');
  assert.match(dock, /window\.history\.replaceState\(null, '', window\.location\.pathname \+ window\.location\.search\)/);
  assert.match(dock, /params\.get\('state'\) !== expectedState/);
  assert.match(dock, /fetch\('\/api\/pi\/session'/);
  assert.match(dock, /hostSession\.user\?\.uid !== data\.user\.uid/);
  assert.match(dock, /body: JSON\.stringify\(\{ accessToken \}\)/);
  assert.doesNotMatch(provider, /accessToken:\s*string\s*\|\s*null|sessionStorage\.setItem/);
});

test('payments scope remains limited to explicit Testnet payment/simulation actions', async () => {
  const cloud = await read('../components/CloudAgentView.tsx');
  const sandbox = await read('../components/PiSandboxPaymentPanel.tsx');
  assert.match(cloud, /pi\.authenticate\(\['username', 'payments'\]/);
  assert.doesNotMatch(cloud, /setAccessToken|setUsername\(auth\.user/);
  assert.match(sandbox, /authenticate\([\s\S]*?\['username', 'payments'\]/);
  assert.match(sandbox, /body: JSON\.stringify\(\{ accessToken: auth\.accessToken \}\)/);
  assert.doesNotMatch(sandbox, /accessToken:\s*auth\.accessToken\s*,\s*authMethod/);
});

test('financial fee routing remains isolated from the identity-only refactor', async () => {
  const route = await read('../app/api/pi/fee-router/route.ts');
  assert.match(route, /verifyPiBearerIdentity\(token\)/);
  assert.match(route, /prepaid_debit/);
  assert.match(route, /issue_x402_voucher/);
});

test('marketplace mutations use the verified host cookie and are scoped to the asset creator', async () => {
  const route = await read('../app/api/marketplace/route.ts');
  assert.match(route, /isSameOriginRequest\(req\)/);
  assert.match(route, /getVerifiedPiCookieSession\(req\)/);
  assert.doesNotMatch(route, /extractBearerToken|verifyPiBearerIdentity|req\.headers\.get\(['"]authorization['"]\)/i);
  assert.match(route, /const expectedCreator = user\.username \?/);
  assert.match(route, /creatorUid !== expectedCreator && creatorUid !== user\.uid/);
  assert.match(route, /creator_uid=eq\.\$\{encodeURIComponent\(creatorUid\)\}/);
  assert.doesNotMatch(route, /resolution=merge-duplicates/);
  assert.match(route, /slug\.length > 80/);
  assert.match(route, /creatorHandle: typeof item\.creator_uid === 'string' && item\.creator_uid\.startsWith\('@'\)/);
  assert.match(route, /: '@pioneer'/);
});


test('marketplace writes report success only after durable Supabase confirmation', async () => {
  const route = await read('../app/api/marketplace/route.ts');
  const registerStart = route.indexOf("if (action === 'register_asset')");
  const visibilityStart = route.indexOf("if (action === 'update_visibility')");
  assert.ok(registerStart >= 0 && visibilityStart > registerStart);
  const registration = route.slice(registerStart, visibilityStart);
  assert.match(registration, /if \(!dbInsert\.ok\)[\s\S]*?registered: false[\s\S]*?persisted: false[\s\S]*?status: 503/);
  assert.doesNotMatch(registration, /store\.developerAssets\s*=/);
  assert.match(registration, /registered: true,\s*persisted: true,\s*persistenceMode: 'supabase'/);

  const visibility = route.slice(visibilityStart);
  assert.match(visibility, /if \(!dbRead\.ok\)[\s\S]*?persisted: false[\s\S]*?status: 503/);
  assert.match(visibility, /if \(!ownerRecord \|\| !creatorUid\)[\s\S]*?status: 404/);
  assert.match(visibility, /if \(!dbPatch\.ok\)[\s\S]*?persisted: false[\s\S]*?status: 503/);
  assert.match(visibility, /updatedRows\.length !== 1/);
  assert.match(visibility, /updatedRows\[0\]\?\.creator_uid !== creatorUid/);
  assert.match(visibility, /updatedRows\[0\]\?\.visibility !== body\.visibility/);
  assert.match(visibility, /updated: true,\s*persisted: true,\s*slug:/);
  assert.doesNotMatch(visibility, /runtimeAsset|runtime_pending_migration|developerAssets/);
});

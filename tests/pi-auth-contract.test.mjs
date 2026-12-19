import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('loads official Pi SDK before application hydration with a request nonce', async () => {
  const layout = await read('../app/layout.tsx');
  assert.match(layout, /https:\/\/sdk\.minepi\.com\/pi-sdk\.js/);
  assert.match(layout, /strategy="beforeInteractive"/);
  assert.match(layout, /nonce=\{nonce\}/);
  assert.doesNotMatch(layout, /next\/font\/google/);
});

test('awaits Pi SDK v2 initialization without passing sandbox', async () => {
  const sdk = await read('../lib/pi-sdk-client.ts');
  assert.match(sdk, /await initialization/);
  assert.match(sdk, /init\(\{ version: '2\.0' \}\)/);
  assert.doesNotMatch(sdk, /init\(\{[^}]*sandbox/);
  assert.match(sdk, /createPayment: \(paymentData: PiPaymentData, callbacks: PiPaymentCallbacks\)/);
});

test('App Studio sign-in delegates to the shared username-only host session', async () => {
  const login = await read('../components/PiAppStudioSignIn.tsx');
  const provider = await read('../components/PiSessionProvider.tsx');
  assert.match(login, /signInWithPiBrowser/);
  assert.doesNotMatch(login, /window\.Pi\.authenticate|authenticate\(\s*\[\s*'username'\s*\]/);
  assert.match(provider, /window\.Pi\.authenticate\(\['username'\]/);
  assert.match(provider, /body: JSON\.stringify\(\{ accessToken: auth\.accessToken \}\)/);
  assert.match(provider, /setAuthenticatedSession\(\{ user: authData\.user, authMethod: 'appstudio' \}\)/);
  assert.doesNotMatch(provider, /sessionStorage\.setItem|localStorage|setAccessToken/);
});

test('App Studio route verifies the access token server-side and does not trust client identity', async () => {
  const route = await read('../app/api/pi/auth/route.ts');
  assert.match(route, /verifyPiAccessToken\(body\.accessToken\)/);
  assert.match(route, /exchangePiAccessToken\(body\.accessToken\)/);
  assert.match(route, /appStudioSession\.user\.uid !== platformUser\.uid/);
  assert.match(route, /user: verified\.user/);
  assert.doesNotMatch(route, /body\.uid|body\.username/);
});

test('Testnet payment panel authenticates payment scope and uses the Pi SDK callbacks', async () => {
  const panel = await read('../components/PiSandboxPaymentPanel.tsx');
  assert.match(panel, /authenticate\(\s*\[\s*'username',\s*'payments'\s*\]/);
  assert.match(panel, /createPayment\(/);
  assert.match(panel, /onReadyForServerApproval/);
  assert.match(panel, /onReadyForServerCompletion/);
  assert.match(panel, /onIncompletePaymentFound|queueIncompletePayment/);
  assert.match(panel, /payment_recover_incomplete/);
  assert.match(panel, /payment_approve/);
  assert.match(panel, /payment_complete/);
  assert.match(panel, /entitlementGranted !== false/);
});

test('Testnet purchase metadata is bounded to server-known demo plans and no entitlement is delivered', async () => {
  const panel = await read('../components/PiSandboxPaymentPanel.tsx');
  const payment = await read('../lib/pi-payment.mjs');
  const route = await read('../app/api/pi/verify/route.ts');
  assert.match(panel, /testnet_payment_0_1_demo/);
  assert.match(panel, /testnet_payment_1_0_demo/);
  assert.match(panel, /network: 'Pi Testnet'/);
  assert.match(payment, /testnet_payment_0_1_demo: '0\.1'/);
  assert.match(payment, /testnet_payment_1_0_demo: '1'/);
  assert.match(route, /network === 'Pi Testnet'/);
  assert.match(route, /entitlementGranted: false/);
  assert.doesNotMatch(panel, /PI_API_KEY|SUPABASE_SERVICE_ROLE_KEY|SUPABASE_SECRET_KEY/);
});

test('protocol gateway diagnostic reuses the verified host session without duplicate Pi authentication', async () => {
  const protocol = await read('../components/ProtocolGatewayView.tsx');
  assert.match(protocol, /fetch\('\/api\/pi\/session'/);
  assert.match(protocol, /credentials:\s*'same-origin'/);
  assert.match(protocol, /Server-verified HttpOnly host session cookie/);
  assert.doesNotMatch(protocol, /initializePiSdk\(|window\.Pi\.authenticate/);
});

test('Pi App Studio sessions use encrypted HttpOnly cookies', async () => {
  const route = await read('../app/api/pi/auth/route.ts');
  const session = await read('../lib/pi-appstudio-session.mjs');
  assert.match(route, /httpOnly:\s*true/);
  assert.match(route, /secure:\s*true/);
  assert.match(route, /sameSite:\s*'none'/);
  assert.match(session, /aes-256-gcm/);
});

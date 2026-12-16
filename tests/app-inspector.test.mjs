import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PI_TRADEMARK_NOTICE,
  analyzeInspectedApp,
  isPrivateOrReservedIp,
  safeFetchExternalApp,
  validateInspectableUrl,
} from '../lib/app-inspector.mjs';

test('SSRF IP filter blocks loopback, RFC1918, cloud metadata, CGNAT, and mapped IPv6', () => {
  const blocked = [
    '127.0.0.1',
    '10.0.0.1',
    '172.16.0.1',
    '172.31.255.254',
    '192.168.1.10',
    '169.254.169.254',
    '100.64.0.5',
    '0.0.0.0',
    '::1',
    '::',
    'fc00::1',
    'fd12:3456::1',
    'fe80::1',
    '::ffff:127.0.0.1',
    '::ffff:7f00:1',
  ];
  for (const ip of blocked) {
    assert.equal(isPrivateOrReservedIp(ip), true, `Expected ${ip} to be blocked`);
  }

  for (const pubIp of ['1.1.1.1', '8.8.8.8', '93.184.216.34', '2606:4700:4700::1111']) {
    assert.equal(isPrivateOrReservedIp(pubIp), false, `Expected ${pubIp} to be public`);
  }
});

test('validateInspectableUrl enforces HTTPS-only and blocks internal hosts & credentials', () => {
  assert.equal(validateInspectableUrl('http://example.com').valid, false);
  assert.equal(validateInspectableUrl('file:///etc/passwd').valid, false);
  assert.equal(validateInspectableUrl('https://user:pass@example.com').valid, false);
  assert.equal(validateInspectableUrl('https://localhost/admin').valid, false);
  assert.equal(validateInspectableUrl('https://metadata.google.internal/').valid, false);
  assert.equal(validateInspectableUrl('https://169.254.169.254/latest').valid, false);
  assert.equal(validateInspectableUrl('https://example.com:8443/app').valid, false);
  assert.equal(validateInspectableUrl('https://foresight-paths-observatory.vercel.app').valid, true);
});

test('safeFetchExternalApp blocks DNS rebinding to private IP and malicious redirects', async () => {
  const blockedDns = await safeFetchExternalApp('https://rebind.example.com', {
    lookupFn: async () => [{ address: '169.254.169.254' }],
  });
  assert.equal(blockedDns.ok, false);
  assert.equal(blockedDns.status, 422);

  // Public initial host redirecting to 127.0.0.1 must also be blocked on redirect hop
  const blockedRedirect = await safeFetchExternalApp('https://public.example.com', {
    lookupFn: async () => [{ address: '93.184.216.34' }],
    fetchImpl: async () =>
      new Response(null, {
        status: 302,
        headers: { location: 'https://127.0.0.1/secret' },
      }),
  });
  assert.equal(blockedRedirect.ok, false);
  assert.equal(blockedRedirect.status, 422);
});

test('safeFetchExternalApp + analyzeInspectedApp audits HTML compliance and computes Pi protection quote', async () => {
  const sampleHtml = `
    <!doctype html>
    <html>
      <head>
        <title>Foresight-Paths Observatory</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <script src="https://sdk.minepi.com/pi-sdk.js"></script>
      </head>
      <body>
        <script>window.Pi.init({ version: '2.0', sandbox: true });</script>
        <a href="/privacy">Privacy Policy</a>
        <a href="/terms">Terms</a>
        <p>${PI_TRADEMARK_NOTICE}</p>
      </body>
    </html>
  `;

  const res = await safeFetchExternalApp('https://foresight-paths-observatory.vercel.app', {
    lookupFn: async () => [{ address: '76.76.21.21' }],
    fetchImpl: async () =>
      new Response(sampleHtml, {
        status: 200,
        headers: {
          'content-type': 'text/html; charset=utf-8',
          'strict-transport-security': 'max-age=63072000',
        },
      }),
  });

  assert.equal(res.ok, true);
  const report = analyzeInspectedApp({
    finalUrl: res.finalUrl,
    statusCode: res.statusCode,
    responseMs: res.responseMs,
    headers: res.headers,
    html: res.html,
    customProtectionPricePi: '0.0000021',
  });
  assert.equal(report.readinessScore, 100);
  assert.equal(report.recommendedPackage.currency, 'PI');
  assert.equal(report.recommendedPackage.routingDecision.route, 'prepaid_topup_required');

  // Misleading Pi prefix check
  const badNameReport = analyzeInspectedApp({
    finalUrl: 'https://example.org',
    statusCode: 200,
    responseMs: 120,
    html: '<title>Pi Exchange App</title>',
  });
  assert.equal(badNameReport.summaryFlags.misleadingPiPrefix, true);
});

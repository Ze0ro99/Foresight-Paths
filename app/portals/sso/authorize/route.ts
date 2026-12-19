import { randomBytes } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  getPiPortalSsoClient,
  isPiPortalSsoEnabled,
  isValidPortalSsoState,
} from '@/lib/pi-portal-sso.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function errorPage(message: string, status: number) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Foresight sign-in</title></head><body><main><h1>Foresight Pi sign-in</h1><p>${message}</p><p>Return to the portal and try again.</p></main></body></html>`;
  return new NextResponse(html, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store, private',
      'Referrer-Policy': 'no-referrer',
      'X-Frame-Options': 'DENY',
      'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'",
    },
  });
}

function safeJson(value: unknown) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export async function GET(req: NextRequest) {
  if (!isPiPortalSsoEnabled(process.env)) {
    return errorPage('Single sign-on is not enabled for this Pi Testnet app.', 404);
  }
  const clientId = req.nextUrl.searchParams.get('client_id') || '';
  const state = req.nextUrl.searchParams.get('state') || '';
  const client = getPiPortalSsoClient(clientId, process.env);
  if (!client || !isValidPortalSsoState(state)) {
    return errorPage('The registered portal or one-time state is invalid.', 400);
  }

  const nonce = randomBytes(18).toString('base64url');
  const config = safeJson({ clientId, state, targetOrigin: client.origin });
  const script = `
    (async function () {
      const config = ${config};
      const status = document.getElementById('status');
      const fail = (message) => { status.textContent = message; };
      try {
        if (!window.Pi) throw new Error('Open this sign-in window inside Pi Browser.');
        window.Pi.init({ version: '2.0', sandbox: false });

        let authStatus = await fetch('/api/pi/auth', {
          method: 'GET',
          credentials: 'same-origin',
          cache: 'no-store'
        });
        let authData = authStatus.ok ? await authStatus.json() : null;

        if (!authData?.authenticated || !authData?.user?.walletAddress) {
          status.textContent = 'Approve the wallet-address permission in Pi Browser…';
          const auth = await window.Pi.authenticate(['username', 'wallet_address'], function () {});
          if (!auth || typeof auth.accessToken !== 'string' || !auth.accessToken) {
            throw new Error('Pi did not return an access token.');
          }
          authStatus = await fetch('/api/pi/auth', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ accessToken: auth.accessToken }),
            cache: 'no-store'
          });
          authData = authStatus.ok ? await authStatus.json() : null;
          if (!authStatus.ok || !authData?.authenticated || !authData?.user?.walletAddress) {
            throw new Error(authData?.error || 'Pi could not verify the wallet-address permission.');
          }
        }

        status.textContent = 'Creating a one-time secure handoff…';
        const start = await fetch('/api/portals/sso/start', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ clientId: config.clientId, state: config.state }),
          cache: 'no-store'
        });
        const result = await start.json().catch(() => null);
        if (!start.ok || !result?.code || result.targetOrigin !== config.targetOrigin || result.state !== config.state) {
          throw new Error(result?.error || 'The portal handoff could not be created.');
        }
        if (!window.opener || window.opener.closed) throw new Error('Return to the PFO Wallet window and retry.');
        window.opener.postMessage({
          type: 'PI_PORTAL_SSO_CODE',
          code: result.code,
          state: result.state,
          network: 'testnet'
        }, config.targetOrigin);
        status.textContent = 'Sign-in completed. Returning to PFO Wallet…';
        window.close();
      } catch (error) {
        fail(error instanceof Error ? error.message : 'Pi sign-in could not be completed.');
      }
    })();
  `;
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<title>Foresight Pi sign-in</title>
</head>
<body>
<main>
<h1>Continue to PFO Wallet</h1>
<p id="status">Checking the existing Foresight Pi session…</p>
<p>This window verifies your Pi identity with the Foresight Testnet host. The portal receives a one-time code, never your Pi access token.</p>
</main>
<script nonce="${nonce}" src="https://sdk.minepi.com/pi-sdk.js"></script>
<script nonce="${nonce}">${script}</script>
</body>
</html>`;
  return new NextResponse(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store, private',
      'Pragma': 'no-cache',
      'Referrer-Policy': 'no-referrer',
      'X-Frame-Options': 'DENY',
      'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
      'Content-Security-Policy': `default-src 'none'; script-src 'nonce-${nonce}' https://sdk.minepi.com; connect-src 'self' https://api.minepi.com https://*.piappengine.com; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'`,
    },
  });
}

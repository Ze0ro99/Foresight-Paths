import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { readBoundedJsonObject } from '@/lib/bounded-json.mjs';
import { verifyPiAccessToken } from '@/lib/pi-appstudio-auth.mjs';
import {
  createPortalSsoCode,
  getPiPortalSsoClient,
  hashPortalSsoValue,
  isPiPortalSsoEnabled,
  isValidPortalSsoState,
} from '@/lib/pi-portal-sso.mjs';
import { callPiPortalSsoRpc, prunePiPortalSsoExpired } from '@/lib/pi-portal-sso-server';
import {
  openPiAppStudioSession,
  PI_APP_SESSION_COOKIE,
  PI_APP_SESSION_TTL_SECONDS,
  sealPiAppStudioSession,
} from '@/lib/pi-appstudio-session.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function noStore(response: NextResponse) {
  response.headers.set('Cache-Control', 'no-store, private');
  response.headers.set('Pragma', 'no-cache');
  response.headers.set('Vary', 'Cookie, Origin');
  response.headers.set('Referrer-Policy', 'no-referrer');
  return response;
}

function hasSameOrigin(req: NextRequest) {
  const origin = req.headers.get('origin');
  return Boolean(origin && origin === req.nextUrl.origin);
}

export async function POST(req: NextRequest) {
  if (!isPiPortalSsoEnabled(process.env)) {
    return noStore(NextResponse.json({ error: 'Testnet portal SSO is not enabled.' }, { status: 503 }));
  }
  if (!hasSameOrigin(req)) {
    return noStore(NextResponse.json({ error: 'Same-origin SSO initiation is required.' }, { status: 403 }));
  }

  const parsed = await readBoundedJsonObject(req, 2048);
  if (!parsed.ok) {
    return noStore(NextResponse.json({ error: parsed.error }, { status: parsed.status }));
  }
  const clientId = typeof parsed.value.clientId === 'string' ? parsed.value.clientId : '';
  const state = typeof parsed.value.state === 'string' ? parsed.value.state : '';
  const client = getPiPortalSsoClient(clientId, process.env);
  if (!client || !isValidPortalSsoState(state)) {
    return noStore(NextResponse.json({ error: 'The Testnet SSO client or state is invalid.' }, { status: 400 }));
  }

  // Best-effort bounded cleanup keeps expired opaque codes and portal sessions from accumulating.
  try { await prunePiPortalSsoExpired(100); } catch { /* Authentication itself remains authoritative and fail-closed. */ }

  const sessionSecret = process.env.PI_APP_SESSION_SECRET;
  const encrypted = req.cookies.get(PI_APP_SESSION_COOKIE)?.value;
  if (!sessionSecret || sessionSecret.length < 32 || !encrypted) {
    return noStore(NextResponse.json({ error: 'Sign in to the Foresight Testnet host first.' }, { status: 401 }));
  }
  const stored = openPiAppStudioSession(encrypted, sessionSecret);
  if (!stored) {
    return noStore(NextResponse.json({ error: 'The host session is invalid or expired.' }, { status: 401 }));
  }

  try {
    const verified = await verifyPiAccessToken(stored.sessionToken);
    if (verified.uid !== stored.uid || verified.username !== stored.username) {
      return noStore(NextResponse.json({ error: 'The Pi host session identity changed.' }, { status: 401 }));
    }
    if (!verified.walletAddress) {
      return noStore(NextResponse.json({
        error: 'The wallet_address permission must be approved in Pi Browser before opening PFO Wallet.',
        requiredScope: 'wallet_address',
      }, { status: 403 }));
    }
    if (stored.walletAddress && stored.walletAddress !== verified.walletAddress) {
      return noStore(NextResponse.json({ error: 'The consented Pi wallet address changed. Sign in again.' }, { status: 401 }));
    }

    const sessionId = stored.sessionId || randomUUID();
    const remainingTtl = Math.max(1, Math.min(PI_APP_SESSION_TTL_SECONDS, stored.expiresAt - Math.floor(Date.now() / 1000)));
    const needsCookieUpgrade = !stored.sessionId || stored.walletAddress !== verified.walletAddress;
    const upgradedCookie = needsCookieUpgrade
      ? sealPiAppStudioSession({
          sessionToken: stored.sessionToken,
          sessionId,
          user: verified,
        }, sessionSecret, Date.now(), remainingTtl)
      : null;

    const registered = await callPiPortalSsoRpc('pi_portal_sso_register_session', {
      p_session_id: sessionId,
      p_pi_uid: verified.uid,
      p_username: verified.username,
      p_wallet_address: verified.walletAddress,
      p_network: 'testnet',
      p_expires_at: new Date(stored.expiresAt * 1000).toISOString(),
    });
    if (registered !== true) {
      return noStore(NextResponse.json({ error: 'The verified Pi host session could not be registered.' }, { status: 503 }));
    }

    const code = createPortalSsoCode();
    const expiresAt = new Date(Date.now() + 60_000).toISOString();
    const issued = await callPiPortalSsoRpc('pi_portal_sso_issue_handoff', {
      p_code_hash: hashPortalSsoValue(code),
      p_state_hash: hashPortalSsoValue(state),
      p_session_id: sessionId,
      p_client_id: client.clientId,
      p_origin: client.origin,
      p_network: 'testnet',
      p_expires_at: expiresAt,
    });
    if (issued !== true) {
      return noStore(NextResponse.json({ error: 'The host session is revoked or expired.' }, { status: 401 }));
    }

    const response = NextResponse.json({
      code,
      state,
      targetOrigin: client.origin,
      expiresAt,
      method: 'one_time_code',
      network: 'testnet',
    });
    if (upgradedCookie) {
      response.cookies.set(PI_APP_SESSION_COOKIE, upgradedCookie, {
        httpOnly: true,
        secure: true,
        sameSite: 'none',
        path: '/',
        maxAge: remainingTtl,
      });
    }
    return noStore(response);
  } catch {
    return noStore(NextResponse.json({ error: 'The verified Pi session or private SSO registry is temporarily unavailable.' }, { status: 503 }));
  }
}

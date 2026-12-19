import { NextRequest, NextResponse } from 'next/server';
import { readBoundedJsonObject } from '@/lib/bounded-json.mjs';
import {
  constantTimeSecretMatch,
  getPiPortalSsoClient,
  isPiPortalSsoEnabled,
  isValidPiSessionId,
} from '@/lib/pi-portal-sso.mjs';
import { callPiPortalSsoRpc } from '@/lib/pi-portal-sso-server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function noStore(response: NextResponse) {
  response.headers.set('Cache-Control', 'no-store, private');
  response.headers.set('Pragma', 'no-cache');
  return response;
}

function getClient(req: NextRequest) {
  const clientId = req.headers.get('x-portal-client-id') || '';
  const client = getPiPortalSsoClient(clientId, process.env);
  const authorization = req.headers.get('authorization') || '';
  const providedSecret = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
  return client && constantTimeSecretMatch(providedSecret, client.secret) ? client : null;
}

export async function POST(req: NextRequest) {
  if (!isPiPortalSsoEnabled(process.env)) {
    return noStore(NextResponse.json({ active: false }, { status: 503 }));
  }
  const client = getClient(req);
  if (!client) return noStore(NextResponse.json({ active: false, error: 'Portal client is not authorized.' }, { status: 401 }));
  const parsed = await readBoundedJsonObject(req, 1024);
  if (!parsed.ok) return noStore(NextResponse.json({ active: false, error: parsed.error }, { status: parsed.status }));
  const portalSessionId = typeof parsed.value.portalSessionId === 'string' ? parsed.value.portalSessionId : '';
  if (!isValidPiSessionId(portalSessionId)) {
    return noStore(NextResponse.json({ active: false }, { status: 400 }));
  }
  try {
    const result = await callPiPortalSsoRpc('pi_portal_sso_introspect_portal_session', {
      p_portal_session_id: portalSessionId,
      p_client_id: client.clientId,
      p_origin: client.origin,
      p_network: 'testnet',
    });
    if (!result || result.active !== true) {
      return noStore(NextResponse.json({ active: false }, { status: 401 }));
    }
    return noStore(NextResponse.json({
      active: true,
      user: {
        uid: result.pi_uid,
        username: result.username,
        walletAddress: result.wallet_address,
      },
      network: 'testnet',
      expiresAt: result.portal_expires_at,
    }));
  } catch {
    return noStore(NextResponse.json({ active: false, error: 'The host session status is unavailable.' }, { status: 503 }));
  }
}

export async function DELETE(req: NextRequest) {
  if (!isPiPortalSsoEnabled(process.env)) {
    return noStore(NextResponse.json({ revoked: false }, { status: 503 }));
  }
  const client = getClient(req);
  if (!client) return noStore(NextResponse.json({ revoked: false }, { status: 401 }));
  const parsed = await readBoundedJsonObject(req, 1024);
  if (!parsed.ok) return noStore(NextResponse.json({ revoked: false, error: parsed.error }, { status: parsed.status }));
  const portalSessionId = typeof parsed.value.portalSessionId === 'string' ? parsed.value.portalSessionId : '';
  if (!isValidPiSessionId(portalSessionId)) {
    return noStore(NextResponse.json({ revoked: false }, { status: 400 }));
  }
  try {
    const result = await callPiPortalSsoRpc('pi_portal_sso_revoke_portal_session', {
      p_portal_session_id: portalSessionId,
      p_client_id: client.clientId,
      p_origin: client.origin,
      p_network: 'testnet',
    });
    return noStore(NextResponse.json({ revoked: result === true }));
  } catch {
    return noStore(NextResponse.json({ revoked: false, error: 'Portal session revocation is temporarily unavailable.' }, { status: 503 }));
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { readBoundedJsonObject } from '@/lib/bounded-json.mjs';
import {
  constantTimeSecretMatch,
  getPiPortalSsoClient,
  hashPortalSsoValue,
  isPiPortalSsoEnabled,
  isValidPortalSsoCode,
  isValidPortalSsoState,
  createPortalSsoId,
  signPiPortalSsoAssertion,
} from '@/lib/pi-portal-sso.mjs';
import { callPiPortalSsoRpc } from '@/lib/pi-portal-sso-server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function noStore(response: NextResponse) {
  response.headers.set('Cache-Control', 'no-store, private');
  response.headers.set('Pragma', 'no-cache');
  response.headers.set('Referrer-Policy', 'no-referrer');
  return response;
}

export async function POST(req: NextRequest) {
  if (!isPiPortalSsoEnabled(process.env)) {
    return noStore(NextResponse.json({ error: 'Testnet portal SSO is not enabled.' }, { status: 503 }));
  }

  const clientId = req.headers.get('x-portal-client-id') || '';
  const client = getPiPortalSsoClient(clientId, process.env);
  const authorization = req.headers.get('authorization') || '';
  const providedSecret = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
  if (!client || !constantTimeSecretMatch(providedSecret, client.secret)) {
    return noStore(NextResponse.json({ error: 'The portal client is not authorized.' }, { status: 401 }));
  }

  const signingKey = process.env.PI_PORTAL_SSO_SIGNING_PRIVATE_KEY_PEM || '';
  if (!signingKey.includes('PRIVATE KEY')) {
    return noStore(NextResponse.json({ error: 'The Testnet SSO issuer signing key is not configured.' }, { status: 503 }));
  }

  const parsed = await readBoundedJsonObject(req, 2048);
  if (!parsed.ok) return noStore(NextResponse.json({ error: parsed.error }, { status: parsed.status }));
  const code = typeof parsed.value.code === 'string' ? parsed.value.code : '';
  const state = typeof parsed.value.state === 'string' ? parsed.value.state : '';
  if (!isValidPortalSsoCode(code) || !isValidPortalSsoState(state)) {
    return noStore(NextResponse.json({ error: 'The one-time handoff is malformed.' }, { status: 400 }));
  }

  try {
    const portalSessionId = createPortalSsoId();
    const session = await callPiPortalSsoRpc('pi_portal_sso_redeem_handoff', {
      p_code_hash: hashPortalSsoValue(code),
      p_state_hash: hashPortalSsoValue(state),
      p_client_id: client.clientId,
      p_origin: client.origin,
      p_network: 'testnet',
      p_portal_session_id: portalSessionId,
    });
    if (!session || typeof session !== 'object' || session.portal_session_id !== portalSessionId) {
      return noStore(NextResponse.json({ error: 'The one-time handoff was already used, expired, or revoked.' }, { status: 401 }));
    }

    const assertion = signPiPortalSsoAssertion({
      client,
      session,
      portalSessionId,
      privateKeyPem: signingKey,
    });
    return noStore(NextResponse.json({ assertion }));
  } catch {
    return noStore(NextResponse.json({ error: 'The SSO issuer could not redeem the one-time handoff.' }, { status: 503 }));
  }
}

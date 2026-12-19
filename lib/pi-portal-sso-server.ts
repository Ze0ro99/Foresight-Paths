import {
  getSupabaseServerHeaders,
  getSupabaseServerKey,
  getSupabaseServerKeyKind,
  getSupabaseServerUrl,
} from '@/lib/supabase-server-headers.mjs';

const ALLOWED_RPCS = new Set([
  'pi_portal_sso_register_session',
  'pi_portal_sso_issue_handoff',
  'pi_portal_sso_redeem_handoff',
  'pi_portal_sso_introspect_portal_session',
  'pi_portal_sso_revoke_portal_session',
  'pi_portal_sso_revoke_session',
  'pi_portal_sso_is_session_active',
  'pi_portal_sso_prune_expired',
]);

export async function callPiPortalSsoRpc(name: string, body: Record<string, unknown>) {
  if (!ALLOWED_RPCS.has(name)) throw new Error('Unsupported portal SSO database operation.');
  const url = getSupabaseServerUrl();
  const key = getSupabaseServerKey();
  const keyKind = getSupabaseServerKeyKind(key);
  if (!url || (keyKind !== 'secret_key' && keyKind !== 'legacy_service_role_jwt')) {
    throw new Error('Portal SSO private database access is not configured.');
  }

  const response = await fetch(url + '/rest/v1/rpc/' + name, {
    method: 'POST',
    headers: {
      ...getSupabaseServerHeaders(key),
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(body),
    cache: 'no-store',
    signal: AbortSignal.timeout(7000),
  });
  if (!response.ok) throw new Error('Portal SSO database operation failed.');
  return response.json();
}


export async function isPiPortalSsoSessionActive(sessionId: string) {
  const result = await callPiPortalSsoRpc('pi_portal_sso_is_session_active', {
    p_session_id: sessionId,
    p_network: 'testnet',
  });
  return result === true;
}

export async function revokePiPortalSsoSession(sessionId: string) {
  const result = await callPiPortalSsoRpc('pi_portal_sso_revoke_session', {
    p_session_id: sessionId,
    p_network: 'testnet',
  });
  return result === true;
}


export async function registerPiPortalSsoSession(input: {
  sessionId: string;
  uid: string;
  username: string;
  walletAddress: string | null;
  expiresAt: number;
}) {
  const result = await callPiPortalSsoRpc('pi_portal_sso_register_session', {
    p_session_id: input.sessionId,
    p_pi_uid: input.uid,
    p_username: input.username,
    p_wallet_address: input.walletAddress,
    p_network: 'testnet',
    p_expires_at: new Date(input.expiresAt * 1000).toISOString(),
  });
  return result === true;
}


export async function prunePiPortalSsoExpired(batchSize = 100) {
  const result = await callPiPortalSsoRpc('pi_portal_sso_prune_expired', {
    p_batch_size: Math.min(1000, Math.max(1, Math.floor(batchSize))),
  });
  return typeof result === 'number' ? result : 0;
}

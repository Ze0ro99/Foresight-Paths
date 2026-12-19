import {
  createHash,
  createPrivateKey,
  randomBytes,
  randomUUID,
  sign,
  timingSafeEqual,
  verify,
} from 'node:crypto';

export const PI_PORTAL_SSO_ISSUER = 'https://foresight-paths-observatory.vercel.app';
export const PI_PORTAL_SSO_CLIENTS = Object.freeze({
  'pfo-wallet-testnet': Object.freeze({
    clientId: 'pfo-wallet-testnet',
    origin: 'https://pfo-wallet-testnet-portal.vercel.app',
    network: 'testnet',
    scopes: Object.freeze(['username', 'wallet_address']),
  }),
});
export const PI_PORTAL_SSO_CODE_TTL_SECONDS = 60;
export const PI_PORTAL_SSO_ASSERTION_TTL_SECONDS = 60;
export const PI_PORTAL_SSO_PORTAL_TTL_SECONDS = 15 * 60;

const PI_ADDRESS = /^G[A-Z2-7]{55}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const STATE = /^[A-Za-z0-9_-]{32,128}$/;
const CODE = /^[A-Za-z0-9_-]{40,64}$/;

function isRecord(value) {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

export function isPiTestnetSsoRuntime(env = {}) {
  return env.PI_NETWORK === 'Pi Testnet'
    && env.PI_DIRECT_TESTNET_ENABLED === 'true'
    && env.PI_SANDBOX_MODE === 'false'
    && env.NEXT_PUBLIC_PI_SANDBOX_MODE === 'false';
}

export function isPiPortalSsoEnabled(env = {}) {
  return isPiTestnetSsoRuntime(env) && env.PI_PORTAL_SSO_ENABLED === 'true';
}

export function getPiPortalSsoClient(clientId, env = {}) {
  if (!isPiTestnetSsoRuntime(env) || typeof clientId !== 'string') return null;
  const client = PI_PORTAL_SSO_CLIENTS[clientId];
  if (!client || client.network !== 'testnet') return null;
  const secret = clientId === 'pfo-wallet-testnet'
    ? (typeof env.PI_PORTAL_SSO_PFO_WALLET_CLIENT_SECRET === 'string'
      ? env.PI_PORTAL_SSO_PFO_WALLET_CLIENT_SECRET
      : '')
    : '';
  return { ...client, secret };
}

export function isValidPortalSsoState(value) {
  return typeof value === 'string' && STATE.test(value);
}

export function isValidPortalSsoCode(value) {
  return typeof value === 'string' && CODE.test(value);
}

export function isValidPiSessionId(value) {
  return typeof value === 'string' && UUID.test(value);
}

export function isValidPiWalletAddress(value) {
  return typeof value === 'string' && PI_ADDRESS.test(value);
}

export function createPortalSsoCode() {
  return randomBytes(32).toString('base64url');
}

export function createPortalSsoId() {
  return randomUUID();
}

export function hashPortalSsoValue(value) {
  if (typeof value !== 'string' || value.length < 1 || value.length > 512) {
    throw new TypeError('A bounded SSO value is required.');
  }
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

export function constantTimeSecretMatch(provided, expected) {
  if (typeof provided !== 'string' || typeof expected !== 'string'
    || provided.length < 32 || expected.length < 32) return false;
  const left = Buffer.from(provided, 'utf8');
  const right = Buffer.from(expected, 'utf8');
  return left.length === right.length && timingSafeEqual(left, right);
}

function base64urlJson(value) {
  return Buffer.from(JSON.stringify(value), 'utf8').toString('base64url');
}

export function signPiPortalSsoAssertion({
  client,
  session,
  portalSessionId,
  privateKeyPem,
  now = Date.now(),
}) {
  if (!client || client.network !== 'testnet'
    || !isValidPiSessionId(portalSessionId)
    || !isValidPiSessionId(session?.session_id)
    || typeof session?.pi_uid !== 'string' || !session.pi_uid.trim()
    || typeof session?.username !== 'string' || !session.username.trim()
    || !isValidPiWalletAddress(session.wallet_address)
    || typeof privateKeyPem !== 'string' || !privateKeyPem.includes('PRIVATE KEY')) {
    throw new TypeError('A verified Testnet Pi session, approved portal and signing key are required.');
  }

  const issuedAt = Math.floor(now / 1000);
  const portalExpiry = Math.floor(new Date(session.portal_expires_at).getTime() / 1000);
  const sessionExpiry = Math.floor(new Date(session.session_expires_at).getTime() / 1000);
  const expiresAt = Math.min(issuedAt + PI_PORTAL_SSO_ASSERTION_TTL_SECONDS, portalExpiry, sessionExpiry);
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= issuedAt) {
    throw new Error('The Testnet portal session is expired.');
  }

  const header = { alg: 'EdDSA', typ: 'JWT', kid: 'pi-testnet-portal-sso-1' };
  const payload = {
    iss: PI_PORTAL_SSO_ISSUER,
    aud: client.clientId,
    sub: session.pi_uid,
    psid: portalSessionId,
    network: 'testnet',
    username: session.username,
    wallet_address: session.wallet_address,
    scope: [...client.scopes],
    iat: issuedAt,
    exp: expiresAt,
    jti: randomUUID(),
  };
  const signingInput = base64urlJson(header) + '.' + base64urlJson(payload);
  const signature = sign(null, Buffer.from(signingInput, 'utf8'), createPrivateKey(privateKeyPem));
  return signingInput + '.' + signature.toString('base64url');
}

export function verifyPiPortalSsoAssertion(token, {
  publicKeyPem,
  expectedClientId,
  expectedIssuer = PI_PORTAL_SSO_ISSUER,
  now = Date.now(),
} = {}) {
  if (typeof token !== 'string' || token.length > 8192
    || typeof publicKeyPem !== 'string' || !publicKeyPem.includes('PUBLIC KEY')
    || typeof expectedClientId !== 'string' || !expectedClientId) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    const signature = Buffer.from(parts[2], 'base64url');
    if (header?.alg !== 'EdDSA' || header?.typ !== 'JWT'
      || header?.kid !== 'pi-testnet-portal-sso-1' || signature.length !== 64) return null;
    const valid = requireVerify(
      Buffer.from(parts[0] + '.' + parts[1], 'utf8'),
      createPublicKey(publicKeyPem),
      signature,
    );
    if (!valid) return null;

    const nowSeconds = Math.floor(now / 1000);
    if (payload?.iss !== expectedIssuer || payload?.aud !== expectedClientId
      || payload?.network !== 'testnet'
      || typeof payload.sub !== 'string' || !payload.sub.trim() || payload.sub.length > 256
      || !isValidPiSessionId(payload.psid)
      || typeof payload.username !== 'string' || !payload.username.trim() || payload.username.length > 64
      || !isValidPiWalletAddress(payload.wallet_address)
      || !Array.isArray(payload.scope) || !payload.scope.includes('username')
      || !payload.scope.includes('wallet_address')
      || typeof payload.jti !== 'string' || !UUID.test(payload.jti)
      || !Number.isSafeInteger(payload.iat) || !Number.isSafeInteger(payload.exp)
      || payload.iat > nowSeconds + 30 || payload.exp <= nowSeconds
      || payload.exp - payload.iat > PI_PORTAL_SSO_ASSERTION_TTL_SECONDS) return null;

    return {
      issuer: payload.iss,
      audience: payload.aud,
      uid: payload.sub,
      portalSessionId: payload.psid,
      username: payload.username,
      walletAddress: payload.wallet_address,
      network: payload.network,
      scopes: [...payload.scope],
      issuedAt: payload.iat,
      expiresAt: payload.exp,
      tokenId: payload.jti,
    };
  } catch {
    return null;
  }
}

function requireVerify(data, key, signature) {
  // Ed25519 uses a null digest; keeping this wrapper isolates the JWT contract.
  return verify(null, data, key, signature);
}

export function toSafePortalSsoError(error, fallback = 'Pi single sign-on is temporarily unavailable.') {
  if (error && typeof error === 'object' && typeof error.code === 'string') {
    return error.code.slice(0, 64);
  }
  return fallback;
}

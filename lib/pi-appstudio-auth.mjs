export const PI_APPSTUDIO_LOGIN_URL =
  'https://backend.appstudio-u7cm9zhmha0ruwv8.piappengine.com/pi/auth/v1/login';

export const PI_PLATFORM_API_BASE = 'https://api.minepi.com/v2';

export class PiAppStudioAuthError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.name = 'PiAppStudioAuthError';
    this.status = status;
  }
}

/**
 * Verify the SDK access token directly against the official Pi Platform API.
 * App Studio session exchange alone is not treated as the authoritative user lookup.
 */
export async function verifyPiAccessToken(accessToken, fetchImpl = fetch) {
  const token = typeof accessToken === 'string' ? accessToken.trim() : '';
  if (!token || token.length > 8192) {
    throw new PiAppStudioAuthError('A valid Pi access token is required.', 400);
  }

  let response;
  try {
    response = await fetchImpl(PI_PLATFORM_API_BASE + '/me', {
      method: 'GET',
      headers: {
        Authorization: 'Bearer ' + token,
        Accept: 'application/json',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    throw new PiAppStudioAuthError('Pi Platform identity verification is unavailable.', 503);
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new PiAppStudioAuthError(
      response.status === 401 || response.status === 403
        ? 'Pi rejected the access token.'
        : 'Pi Platform could not verify the access token.',
      response.status === 401 || response.status === 403 ? 401 : 502,
    );
  }

  const uid = payload?.uid;
  const username = payload?.username;
  if (
    typeof uid !== 'string' || !uid.trim() || uid.length > 256 ||
    typeof username !== 'string' || !username.trim() || username.length > 64
  ) {
    throw new PiAppStudioAuthError('Pi Platform returned an invalid user identity.', 502);
  }

  const walletAddress = payload?.wallet_address;
  if (walletAddress !== undefined && walletAddress !== null
    && (typeof walletAddress !== 'string' || !/^G[A-Z2-7]{55}$/.test(walletAddress))) {
    throw new PiAppStudioAuthError('Pi Platform returned an invalid consented wallet address.', 502);
  }

  return {
    uid: uid.trim(),
    username: username.trim(),
    ...(typeof walletAddress === 'string' ? { walletAddress } : {}),
  };
}

export async function exchangePiAccessToken(accessToken, fetchImpl = fetch) {
  const token = typeof accessToken === 'string' ? accessToken.trim() : '';
  if (!token || token.length > 8192) {
    throw new PiAppStudioAuthError('A valid Pi access token is required.', 400);
  }

  let response;
  try {
    response = await fetchImpl(PI_APPSTUDIO_LOGIN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ accessToken: token }),
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    throw new PiAppStudioAuthError('App Studio authentication service is unavailable.', 502);
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new PiAppStudioAuthError(
      'App Studio rejected or could not validate the Pi access token.',
      response.status === 401 || response.status === 403 ? 401 : 502,
    );
  }

  const sessionToken = payload?.sessionToken;
  const uid = payload?.user?.uid;
  const username = payload?.user?.username;
  if (
    typeof sessionToken !== 'string' || sessionToken.trim().length < 8 || sessionToken.length > 8192 ||
    typeof uid !== 'string' || !uid.trim() || uid.length > 256 ||
    typeof username !== 'string' || !username.trim() || username.length > 64
  ) {
    throw new PiAppStudioAuthError('App Studio returned an invalid authentication response.', 502);
  }

  return {
    sessionToken: sessionToken.trim(),
    user: { uid: uid.trim(), username: username.trim() },
  };
}

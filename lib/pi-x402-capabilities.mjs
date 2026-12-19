export const PI_X402_FACILITATOR_SUPPORTED_URL = 'https://x402.org/facilitator/supported';

const CAIP2 = /^[a-z0-9]{3,8}:[-_a-zA-Z0-9]{1,32}$/;
const V1_NETWORK = /^[a-z0-9][a-z0-9._:-]{0,63}$/i;
const SCHEME = /^[a-z0-9][a-z0-9-]{0,31}$/;

/** @typedef {Record<string, string | undefined>} X402Environment */
/** @typedef {{ x402Version: number, scheme: string, network: string }} X402SupportedKind */

/**
 * @param {string} value
 * @param {number} version
 */
function validNetwork(value, version) {
  if (typeof value !== 'string' || value.length > 96) return false;
  return version === 2 ? CAIP2.test(value) : version === 1 && V1_NETWORK.test(value);
}
const MAX_KINDS = 100;
const MAX_BYTES = 64 * 1024;

function isRecord(value) {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

/** @param {X402Environment} [env={}] */
export function isPiTestnetX402Environment(env = {}) {
  const network = typeof env.PI_NETWORK === 'string' ? env.PI_NETWORK.trim() : '';
  const serverSandbox = typeof env.PI_SANDBOX_MODE === 'string' ? env.PI_SANDBOX_MODE.trim() : '';
  const browserSandbox = typeof env.NEXT_PUBLIC_PI_SANDBOX_MODE === 'string'
    ? env.NEXT_PUBLIC_PI_SANDBOX_MODE.trim() : '';
  return network === 'Pi Testnet'
    && env.PI_DIRECT_TESTNET_ENABLED === 'true'
    && (serverSandbox === 'true' || serverSandbox === 'false')
    && serverSandbox === browserSandbox;
}

/** @param {unknown} payload @returns {X402SupportedKind[] | null} */
export function parseX402SupportedKinds(payload) {
  if (!isRecord(payload) || !Array.isArray(payload.kinds) || payload.kinds.length > MAX_KINDS) return null;
  const seen = new Set();
  const result = [];
  for (const item of payload.kinds) {
    if (!isRecord(item) || ![1, 2].includes(item.x402Version)
      || typeof item.scheme !== 'string' || !SCHEME.test(item.scheme)
      || typeof item.network !== 'string' || item.network.length > 96) continue;
    const networkValid = item.x402Version === 2 ? CAIP2.test(item.network) : V1_NETWORK.test(item.network);
    if (!networkValid) continue;
    const kind = { x402Version: item.x402Version, scheme: item.scheme, network: item.network };
    const key = [kind.x402Version, kind.scheme, kind.network].join('|');
    if (!seen.has(key)) {
      seen.add(key);
      result.push(kind);
    }
  }
  return result.length ? result : null;
}

/**
 * @param {X402Environment} env
 * @returns {{ configured: boolean, valid: boolean, network?: string, scheme?: string, version?: number }}
 */
function configuredScheme(env) {
  const network = typeof env.PI_X402_TESTNET_NETWORK_ID === 'string' ? env.PI_X402_TESTNET_NETWORK_ID.trim() : '';
  const scheme = typeof env.PI_X402_TESTNET_SCHEME === 'string' ? env.PI_X402_TESTNET_SCHEME.trim() : '';
  const rawVersion = typeof env.PI_X402_TESTNET_VERSION === 'string' ? env.PI_X402_TESTNET_VERSION.trim() : '';
  const version = rawVersion === '1' || rawVersion === '2' ? Number(rawVersion) : null;
  if (!network && !scheme && version === null) return { configured: false, valid: false };
  const valid = version !== null && validNetwork(network, version) && SCHEME.test(scheme);
  return { configured: true, valid, ...(valid ? { network, scheme, version } : {}) };
}

/**
 * @param {{ env?: X402Environment, supportedKinds?: X402SupportedKind[], facilitatorReachable?: boolean, checkedAtUtc?: string | null }} [options]
 */
export function resolvePiTestnetX402Readiness({
  env = {}, supportedKinds = [], facilitatorReachable = true, checkedAtUtc = null,
} = {}) {
  const testnetEnvironmentVerified = isPiTestnetX402Environment(env);
  const config = configuredScheme(env);
  const exactMatch = config.valid
    ? supportedKinds.some((kind) => kind.x402Version === config.version
      && kind.scheme === config.scheme && kind.network === config.network)
    : null;
  let status = 'pi_scheme_not_configured';
  if (!testnetEnvironmentVerified) status = 'testnet_environment_not_verified';
  else if (!facilitatorReachable) status = 'facilitator_unavailable';
  else if (config.configured && !config.valid) status = 'pi_scheme_configuration_invalid';
  else if (config.valid && exactMatch) status = 'scheme_advertised_payment_flow_not_implemented';
  else if (config.valid) status = 'facilitator_does_not_advertise_configured_pi_scheme';
  return {
    protocol: 'x402',
    network: 'Pi Testnet',
    mode: 'read_only_capability_discovery',
    status,
    testnetEnvironmentVerified,
    piSchemeConfigured: config.valid,
    piNetworkIdentifier: config.valid ? config.network : null,
    scheme: config.valid ? config.scheme : null,
    x402Version: config.valid ? config.version : null,
    facilitatorAdvertisesExactPiScheme: exactMatch,
    paymentExecutionEnabled: false,
    verification: 'not_implemented',
    settlement: 'not_implemented',
    entitlementDelivery: 'disabled',
    checkedAtUtc: typeof checkedAtUtc === 'string' ? checkedAtUtc : null,
    requiredConfiguration: config.valid ? [] : [
      'Official Pi Testnet x402 network identifier (CAIP-2)',
      'Official Pi x402 payment scheme name',
      'Official x402 protocol version for the Pi scheme',
    ],
  };
}

/**
 * @param {typeof fetch} [fetchImpl]
 * @returns {Promise<{ ok: boolean, reason: string, httpStatus: number | null, kinds: X402SupportedKind[] }>}
 */
export async function fetchX402SupportedKinds(fetchImpl = fetch) {
  try {
    const response = await fetchImpl(PI_X402_FACILITATOR_SUPPORTED_URL, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(4000),
    });
    if (!response || response.ok !== true) {
      return { ok: false, reason: 'facilitator_http_error', httpStatus: Number(response?.status) || null, kinds: [] };
    }
    const raw = await response.text();
    if (new TextEncoder().encode(raw).byteLength > MAX_BYTES) {
      return { ok: false, reason: 'facilitator_response_too_large', httpStatus: response.status, kinds: [] };
    }
    let payload;
    try { payload = JSON.parse(raw); } catch {
      return { ok: false, reason: 'facilitator_invalid_json', httpStatus: response.status, kinds: [] };
    }
    const kinds = parseX402SupportedKinds(payload);
    if (!kinds) return { ok: false, reason: 'facilitator_capability_schema_invalid', httpStatus: response.status, kinds: [] };
    return { ok: true, reason: 'available', httpStatus: response.status, kinds };
  } catch {
    return { ok: false, reason: 'facilitator_unavailable', httpStatus: null, kinds: [] };
  }
}

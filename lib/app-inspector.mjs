import dns from 'node:dns/promises';
import net from 'node:net';
import { parsePiStroopsSafe, routeTransactionByPrice } from './fee-router.mjs';

export const PI_TRADEMARK_NOTICE =
  'Pi, Pi Network and the Pi logo are trademarks of the Pi Community Company.';

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata.google.internal',
  'metadata',
  '169.254.169.254',
]);

function ipv4ToUint32(ip) {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return null;
  }
  return (((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3]) >>> 0;
}

function inCidr4(ipNum, baseIp, prefixLen) {
  const baseNum = ipv4ToUint32(baseIp);
  if (baseNum === null) return false;
  const mask = prefixLen === 0 ? 0 : (0xffffffff << (32 - prefixLen)) >>> 0;
  return (ipNum & mask) === (baseNum & mask);
}

/**
 * Checks whether an IPv4 or IPv6 address is loopback, private, link-local,
 * CGNAT, cloud metadata, multicast, or otherwise reserved (SSRF prevention).
 * @param {string} rawIp
 * @returns {boolean}
 */
export function isPrivateOrReservedIp(rawIp) {
  if (typeof rawIp !== 'string') return true;
  const ip = rawIp.trim().toLowerCase().split('%')[0];
  const version = net.isIP(ip);
  if (version === 0) return true;

  if (version === 4) {
    const n = ipv4ToUint32(ip);
    if (n === null) return true;
    return (
      inCidr4(n, '0.0.0.0', 8) ||
      inCidr4(n, '10.0.0.0', 8) ||
      inCidr4(n, '100.64.0.0', 10) ||
      inCidr4(n, '127.0.0.0', 8) ||
      inCidr4(n, '169.254.0.0', 16) ||
      inCidr4(n, '172.16.0.0', 12) ||
      inCidr4(n, '192.0.0.0', 24) ||
      inCidr4(n, '192.0.2.0', 24) ||
      inCidr4(n, '192.168.0.0', 16) ||
      inCidr4(n, '198.18.0.0', 15) ||
      inCidr4(n, '198.51.100.0', 24) ||
      inCidr4(n, '203.0.113.0', 24) ||
      inCidr4(n, '224.0.0.0', 4) ||
      inCidr4(n, '240.0.0.0', 4)
    );
  }

  // IPv6 checks
  if (ip === '::' || ip === '::1') return true;
  // IPv4-mapped IPv6 dotted form: ::ffff:127.0.0.1 or ::ffff:169.254.169.254
  const mappedDotted = ip.match(/::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
  if (mappedDotted) {
    return isPrivateOrReservedIp(mappedDotted[1]);
  }
  // IPv4-mapped IPv6 hex form: ::ffff:7f00:1
  const mappedHex = ip.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i);
  if (mappedHex) {
    const hi = parseInt(mappedHex[1], 16);
    const lo = parseInt(mappedHex[2], 16);
    const reconstructed = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
    return isPrivateOrReservedIp(reconstructed);
  }

  // Normalize leading hextet for prefix matching
  const firstHextet = ip.split(':')[0];
  if (firstHextet) {
    const val = parseInt(firstHextet, 16);
    if (!Number.isNaN(val)) {
      if ((val & 0xfe00) === 0xfc00) return true; // fc00::/7 Unique local
      if ((val & 0xffc0) === 0xfe80) return true; // fe80::/10 Link-local
      if ((val & 0xff00) === 0xff00) return true; // ff00::/8 Multicast
    }
  }
  if (ip.startsWith('2001:db8:') || ip.startsWith('64:ff9b:') || ip.startsWith('100::')) {
    return true;
  }

  return false;
}

/**
 * Validates that a submitted URL is strictly public HTTPS with no embedded credentials or blocked hosts.
 * @param {string} rawUrl
 * @returns {{ valid: true; url: URL } | { valid: false; reason: string; code: string }}
 */
export function validateInspectableUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || rawUrl.trim().length < 8 || rawUrl.length > 512) {
    return { valid: false, code: 'invalid_url', reason: 'A valid HTTPS URL (max 512 chars) is required.' };
  }
  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { valid: false, code: 'malformed_url', reason: 'Malformed URL format.' };
  }

  if (parsed.protocol !== 'https:') {
    return { valid: false, code: 'https_required', reason: 'Only public HTTPS URLs are permitted for inspection.' };
  }
  if (parsed.username || parsed.password) {
    return { valid: false, code: 'credentials_forbidden', reason: 'Embedded URL credentials are not allowed.' };
  }
  if (parsed.port && parsed.port !== '443') {
    return { valid: false, code: 'port_restricted', reason: 'Only standard HTTPS port 443 is permitted.' };
  }

  const hostname = parsed.hostname.toLowerCase().replace(/\.+$/, '');
  if (!hostname) {
    return { valid: false, code: 'missing_host', reason: 'Hostname is missing.' };
  }
  if (
    BLOCKED_HOSTNAMES.has(hostname) ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.arpa')
  ) {
    return { valid: false, code: 'ssrf_blocked_host', reason: 'Internal or loopback hostnames are blocked.' };
  }

  const cleanIpHost = hostname.startsWith('[') && hostname.endsWith(']') ? hostname.slice(1, -1) : hostname;
  if (net.isIP(cleanIpHost) !== 0 && isPrivateOrReservedIp(cleanIpHost)) {
    return { valid: false, code: 'ssrf_blocked_ip', reason: 'Private, loopback, or reserved IP targets are blocked.' };
  }

  return { valid: true, url: parsed };
}

/**
 * Resolves DNS for hostname and verifies EVERY resolved IP is public (prevents DNS rebinding/SSRF).
 * @param {string} hostname
 * @param {(host: string, opts: { all: true; verbatim: boolean }) => Promise<Array<{ address: string }>>} [lookupFn]
 */
export async function assertPublicHostname(
  hostname,
  lookupFn = (host, opts) => dns.lookup(host, opts)
) {
  const cleanHost = hostname.startsWith('[') && hostname.endsWith(']') ? hostname.slice(1, -1) : hostname;
  if (net.isIP(cleanHost) !== 0) {
    if (isPrivateOrReservedIp(cleanHost)) {
      throw new Error('ssrf_blocked_ip');
    }
    return [cleanHost];
  }

  const records = await lookupFn(cleanHost, { all: true, verbatim: true });
  if (!Array.isArray(records) || records.length === 0) {
    throw new Error('dns_no_records');
  }
  const addresses = [];
  for (const record of records) {
    if (!record?.address || isPrivateOrReservedIp(record.address)) {
      throw new Error('ssrf_blocked_resolved_ip');
    }
    addresses.push(record.address);
  }
  return addresses;
}

/**
 * Safely fetches an external HTTPS app page with SSRF validation on every redirect hop,
 * strict timeout (6s), and capped body read (256 KB). Never executes fetched code.
 */
export async function safeFetchExternalApp(
  rawUrl,
  {
    fetchImpl = fetch,
    lookupFn = (host, opts) => dns.lookup(host, opts),
    maxRedirects = 3,
    timeoutMs = 6000,
    maxBytes = 262_144,
  } = {}
) {
  let currentUrl = rawUrl;
  let redirectsCount = 0;
  const startedAt = Date.now();

  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    const checked = validateInspectableUrl(currentUrl);
    if (!checked.valid) {
      return { ok: false, status: 422, code: checked.code, error: checked.reason };
    }
    try {
      await assertPublicHostname(checked.url.hostname, lookupFn);
    } catch (err) {
      const code = err instanceof Error ? err.message : 'ssrf_blocked';
      return {
        ok: false,
        status: 422,
        code,
        error: 'Target resolved to a private, loopback, or unavailable network address.',
      };
    }

    let response;
    try {
      response = await fetchImpl(checked.url.toString(), {
        method: 'GET',
        redirect: 'manual',
        cache: 'no-store',
        headers: {
          Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5',
          'User-Agent': 'Foresight-Paths-Inspector/1.0 (+https://foresight-paths-observatory.vercel.app)',
        },
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch {
      return {
        ok: false,
        status: 502,
        code: 'upstream_unreachable',
        error: 'Unable to connect to the target HTTPS application within timeout.',
      };
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location || hop === maxRedirects) {
        return {
          ok: false,
          status: 422,
          code: 'redirect_limit_or_missing',
          error: 'Target exceeded redirect limit or returned an invalid redirect location.',
        };
      }
      try {
        currentUrl = new URL(location, checked.url).toString();
      } catch {
        return { ok: false, status: 422, code: 'invalid_redirect', error: 'Invalid redirect URL.' };
      }
      redirectsCount += 1;
      continue;
    }

    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    let html = '';
    if (response.body && typeof response.body.getReader === 'function') {
      const reader = response.body.getReader();
      const chunks = [];
      let totalBytes = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          const remaining = maxBytes - totalBytes;
          if (remaining <= 0) break;
          const slice = value.byteLength > remaining ? value.subarray(0, remaining) : value;
          chunks.push(slice);
          totalBytes += slice.byteLength;
          if (totalBytes >= maxBytes) {
            await reader.cancel().catch(() => undefined);
            break;
          }
        }
      }
      const merged = Buffer.concat(chunks.map((c) => Buffer.from(c)));
      html = merged.toString('utf8');
    } else {
      const text = await response.text().catch(() => '');
      html = text.slice(0, maxBytes);
    }

    const headers = {};
    for (const key of [
      'content-security-policy',
      'strict-transport-security',
      'x-content-type-options',
      'x-frame-options',
      'content-type',
    ]) {
      const val = response.headers.get(key);
      if (val) headers[key] = val;
    }

    return {
      ok: true,
      finalUrl: checked.url.toString(),
      statusCode: response.status,
      responseMs: Math.max(1, Date.now() - startedAt),
      contentType,
      headers,
      html,
      redirectsCount,
    };
  }

  return { ok: false, status: 422, code: 'redirect_loop', error: 'Redirect loop blocked.' };
}

/**
 * Analyzes an external Pi ecosystem web app HTML + headers without executing remote code,
 * producing compliance findings and a customizable Pi-denominated protection bundle.
 */
export function analyzeInspectedApp({
  finalUrl,
  statusCode,
  responseMs,
  headers = {},
  html = '',
  customProtectionPricePi = '0.0001',
  horizonBaseFeeStroops = '100000',
  preferredMicroMode = 'prepaid_credit',
}) {
  const safeHtml = typeof html === 'string' ? html : '';
  const titleMatch = safeHtml.match(/<title[^>]*>([^<]{1,180})<\/title>/i);
  const pageTitle = titleMatch ? titleMatch[1].trim() : new URL(finalUrl).hostname;

  const httpsEnforced = finalUrl.startsWith('https://');
  const piSdkDetected = /sdk\.minepi\.com\/pi-sdk\.js/i.test(safeHtml);
  const piInitDetected = /\bPi\.init\s*\(/i.test(safeHtml);
  const viewportMetaDetected = /<meta[^>]+name=["']viewport["']/i.test(safeHtml);
  const privacyLinkDetected = /href=["'][^"']*privacy[^"']*["']|privacy policy|سياسة الخصوصية/i.test(safeHtml);
  const termsLinkDetected = /href=["'][^"']*terms[^"']*["']|terms of (use|service)|الشروط/i.test(safeHtml);
  const trademarkNoticeDetected = /Pi Community Company|trademarks of the Pi/i.test(safeHtml);
  const misleadingPiPrefix = /^pi\s+[a-z0-9]/i.test(pageTitle) && !/pi network/i.test(pageTitle);
  const hasHsts = Boolean(headers['strict-transport-security']);
  const hasCsp = Boolean(headers['content-security-policy']);
  const hasNoSniff = Boolean(headers['x-content-type-options']);

  const checks = [
    { key: 'https_enforced', passed: httpsEnforced, severity: 'high' },
    { key: 'pi_sdk_official', passed: piSdkDetected, severity: 'high' },
    { key: 'pi_init_present', passed: piInitDetected, severity: 'medium' },
    { key: 'viewport_responsive', passed: viewportMetaDetected, severity: 'medium' },
    { key: 'privacy_policy_link', passed: privacyLinkDetected, severity: 'high' },
    { key: 'terms_link', passed: termsLinkDetected, severity: 'medium' },
    { key: 'trademark_notice', passed: trademarkNoticeDetected, severity: 'medium' },
    { key: 'non_misleading_title', passed: !misleadingPiPrefix, severity: 'medium' },
    { key: 'security_headers_csp_hsts', passed: hasHsts || hasCsp || hasNoSniff, severity: 'low' },
  ];

  let score = 0;
  const weights = {
    https_enforced: 15,
    pi_sdk_official: 20,
    pi_init_present: 10,
    viewport_responsive: 10,
    privacy_policy_link: 15,
    terms_link: 10,
    trademark_notice: 10,
    non_misleading_title: 5,
    security_headers_csp_hsts: 5,
  };
  for (const c of checks) {
    if (c.passed) score += weights[c.key] ?? 0;
  }

  const parsedPrice = parsePiStroopsSafe(customProtectionPricePi);
  const effectivePricePi = parsedPrice ? customProtectionPricePi : '0.0001';
  const routing = routeTransactionByPrice({
    pricePi: effectivePricePi,
    horizonBaseFeeStroops,
    preferredMicroMode,
    prepaidBalancePi: '0',
  });

  const recommendedPackage = {
    packageSlug: `inspector_shield_${new URL(finalUrl).hostname.replace(/[^a-z0-9]/gi, '_').slice(0, 32)}`,
    recommendedModules: [
      !piSdkDetected || !piInitDetected ? 'mcp_pi_sdk_verifier' : 'mcp_header_sentinel',
      !privacyLinkDetected || !trademarkNoticeDetected ? 'pios_compliance_kit' : 'pirc2_subscription_guard',
      'solohost_circuit_breaker_254',
    ],
    currency: 'PI',
    customPricePi: routing.pricePi,
    routingDecision: routing,
  };

  return {
    inspectedUrl: finalUrl,
    pageTitle,
    httpStatus: statusCode,
    responseMs,
    readinessScore: score,
    checks,
    summaryFlags: {
      httpsEnforced,
      piSdkDetected,
      piInitDetected,
      viewportMetaDetected,
      privacyLinkDetected,
      termsLinkDetected,
      trademarkNoticeDetected,
      misleadingPiPrefix,
      hasHsts,
      hasCsp,
      hasNoSniff,
    },
    recommendedPackage,
    trademarkNoticeRequired: PI_TRADEMARK_NOTICE,
  };
}

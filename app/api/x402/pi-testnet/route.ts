import { NextResponse } from 'next/server';
import {
  fetchX402SupportedKinds,
  PI_X402_FACILITATOR_SUPPORTED_URL,
  resolvePiTestnetX402Readiness,
} from '@/lib/pi-x402-capabilities.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const HEADERS = { 'Cache-Control': 'public, max-age=60, stale-while-revalidate=30' };

export async function GET() {
  const initial = resolvePiTestnetX402Readiness({
    env: process.env,
    supportedKinds: [],
    facilitatorReachable: false,
  });

  // Do not query any facilitator unless this runtime is explicitly Pi Testnet.
  if (!initial.testnetEnvironmentVerified) {
    return NextResponse.json({
      ...initial,
      facilitator: {
        name: 'x402.org public development capability list',
        endpoint: PI_X402_FACILITATOR_SUPPORTED_URL,
        status: 'not_queried_outside_explicit_testnet',
        advertisedKinds: [],
      },
      note: 'Pi x402 capability discovery is restricted to the explicitly configured Pi Testnet runtime.',
    }, { status: 404, headers: HEADERS });
  }

  const lookup = await fetchX402SupportedKinds((url, init) => fetch(url, {
    ...init,
    next: { revalidate: 60 },
  }));
  if (!lookup.ok) {
    const unavailable = resolvePiTestnetX402Readiness({
      env: process.env,
      supportedKinds: [],
      facilitatorReachable: false,
      checkedAtUtc: new Date().toISOString(),
    });
    return NextResponse.json({
      ...unavailable,
      facilitator: {
        name: 'x402.org public development capability list',
        endpoint: PI_X402_FACILITATOR_SUPPORTED_URL,
        status: lookup.reason,
        advertisedKinds: [],
      },
      note: 'Read-only discovery failed. Paid tool execution, verification and settlement remain disabled.',
    }, { status: 503, headers: HEADERS });
  }

  const readiness = resolvePiTestnetX402Readiness({
    env: process.env,
    supportedKinds: lookup.kinds,
    facilitatorReachable: true,
    checkedAtUtc: new Date().toISOString(),
  });
  return NextResponse.json({
    ...readiness,
    facilitator: {
      name: 'x402.org public development capability list',
      endpoint: PI_X402_FACILITATOR_SUPPORTED_URL,
      status: 'reachable',
      httpStatus: lookup.httpStatus,
      advertisedKinds: lookup.kinds,
    },
    note: 'Capability discovery only. It does not create payment challenges, call verify or settle, execute paid tools, or grant entitlements. Stellar Testnet support is not Pi Testnet support.',
  }, { headers: HEADERS });
}

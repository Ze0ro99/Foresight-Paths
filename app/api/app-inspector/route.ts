import { NextRequest, NextResponse } from 'next/server';
import {
  analyzeInspectedApp,
  safeFetchExternalApp,
} from '@/lib/app-inspector.mjs';
import { parsePiStroopsSafe } from '@/lib/fee-router.mjs';
import { fetchLiveHorizonBaseFee, supabaseServiceRest } from '@/lib/server-v1-helpers';

export const dynamic = 'force-dynamic';
export const maxDuration = 15;

export async function POST(req: NextRequest) {
  let body: {
    url?: string;
    customProtectionPricePi?: string | number;
    preferredMicroMode?: 'prepaid_credit' | 'x402_batch_voucher';
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  if (!body.url || typeof body.url !== 'string') {
    return NextResponse.json({ error: 'An HTTPS application url is required.' }, { status: 400 });
  }

  const customPricePi =
    body.customProtectionPricePi !== undefined
      ? parsePiStroopsSafe(body.customProtectionPricePi)
        ? String(body.customProtectionPricePi)
        : null
      : '0.0001';

  if (customPricePi === null) {
    return NextResponse.json(
      { error: 'customProtectionPricePi must be a positive Pi decimal with <= 7 fractional digits.' },
      { status: 400 }
    );
  }

  const fetchResult = await safeFetchExternalApp(body.url);
  if (!fetchResult.ok) {
    return NextResponse.json(
      {
        inspected: false,
        code: fetchResult.code,
        error: fetchResult.error,
      },
      { status: fetchResult.status ?? 422 }
    );
  }

  const horizon = await fetchLiveHorizonBaseFee();
  const report = analyzeInspectedApp({
    finalUrl: fetchResult.finalUrl as string,
    statusCode: fetchResult.statusCode as number,
    responseMs: fetchResult.responseMs as number,
    headers: fetchResult.headers,
    html: fetchResult.html,
    customProtectionPricePi: customPricePi,
    horizonBaseFeeStroops: horizon.baseFeeStroops,
    preferredMicroMode:
      body.preferredMicroMode === 'x402_batch_voucher' ? 'x402_batch_voucher' : 'prepaid_credit',
  });

  // Best-effort non-blocking sanitized inspection summary persistence
  await supabaseServiceRest('app_inspection_reports', {
    method: 'POST',
    body: JSON.stringify({
      inspected_url: report.inspectedUrl,
      readiness_score: report.readinessScore,
      http_status: report.httpStatus,
      response_ms: report.responseMs,
      summary_flags: report.summaryFlags,
      recommended_price_pi: report.recommendedPackage.customPricePi,
    }),
  });

  return NextResponse.json(
    {
      inspected: true,
      redirectsFollowed: fetchResult.redirectsCount,
      horizon,
      report,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

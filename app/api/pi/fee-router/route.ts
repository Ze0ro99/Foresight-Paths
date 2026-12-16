import { NextRequest, NextResponse } from 'next/server';
import {
  DEFAULT_PREPAID_PACKS_PI,
  ONCHAIN_MIN_PI,
  buildServerXdrTxSpec,
  isValidIdempotencyKey,
  parsePiStroopsSafe,
  routeTransactionByPrice,
} from '@/lib/fee-router.mjs';
import { AUTHORITATIVE_PLAN_PRICES_PI } from '@/lib/pi-payment.mjs';
import { AUTHORITATIVE_MARKETPLACE_CATALOG } from '@/lib/marketplace-catalog.mjs';
import {
  extractBearerToken,
  fetchLiveHorizonBaseFee,
  getV1RuntimeStore,
  sha256Hex,
  supabaseServiceRest,
  verifyPiBearerIdentity,
} from '@/lib/server-v1-helpers';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const rawPrice = searchParams.get('pricePi') ?? '0.0001';
  const preferredMicroMode =
    searchParams.get('preferredMicroMode') === 'x402_batch_voucher'
      ? 'x402_batch_voucher'
      : 'prepaid_credit';
  const prepaidBalancePi = searchParams.get('prepaidBalancePi') ?? '0';

  if (!parsePiStroopsSafe(rawPrice)) {
    return NextResponse.json(
      { error: 'Invalid pricePi query parameter. Expected positive decimal with <= 7 fractional digits.' },
      { status: 400 }
    );
  }

  const horizon = await fetchLiveHorizonBaseFee();
  const decision = routeTransactionByPrice({
    pricePi: rawPrice,
    horizonBaseFeeStroops: horizon.baseFeeStroops,
    prepaidBalancePi,
    preferredMicroMode,
  });

  const xdrSpec = buildServerXdrTxSpec({
    amountPi: decision.onChainEligible ? decision.pricePi : decision.recommendedTopupPackPi ?? '0.1',
    horizonBaseFeeStroops: horizon.baseFeeStroops,
    memo: decision.onChainEligible ? 'foresight-direct-pi' : 'foresight-batch-topup',
  });

  return NextResponse.json(
    {
      service: 'Foresight-Paths Automatic Fee & Transaction Router',
      network: 'Pi Testnet',
      onChainMinimumPi: ONCHAIN_MIN_PI,
      prepaidTopupPacksPi: DEFAULT_PREPAID_PACKS_PI,
      authoritativeTopupPlans: {
        prepaid_topup_0_1: AUTHORITATIVE_PLAN_PRICES_PI.prepaid_topup_0_1,
        prepaid_topup_1_0: AUTHORITATIVE_PLAN_PRICES_PI.prepaid_topup_1_0,
      },
      horizon,
      routing: decision,
      xdrSpec,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(req: NextRequest) {
  let body: {
    action?: 'quote' | 'build_xdr_spec' | 'prepaid_debit' | 'issue_x402_voucher';
    pricePi?: string | number;
    assetSlug?: string;
    preferredMicroMode?: 'prepaid_credit' | 'x402_batch_voucher';
    prepaidBalancePi?: string | number;
    idempotencyKey?: string;
    destinationPublicKey?: string;
    memo?: string;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const action = body.action ?? 'quote';
  const horizon = await fetchLiveHorizonBaseFee();

  // Resolve authoritative price if assetSlug is provided from server catalog
  const catalogMatch = body.assetSlug
    ? AUTHORITATIVE_MARKETPLACE_CATALOG.find((a) => a.slug === body.assetSlug)
    : undefined;
  const effectivePriceRaw = catalogMatch ? catalogMatch.defaultPricePi : body.pricePi ?? '0.0001';

  if (!parsePiStroopsSafe(effectivePriceRaw)) {
    return NextResponse.json(
      { error: 'A valid positive Pi price (up to 7 decimal places, min 0.0000001 Pi) is required.' },
      { status: 400 }
    );
  }

  if (action === 'quote' || action === 'build_xdr_spec') {
    const routing = routeTransactionByPrice({
      pricePi: effectivePriceRaw,
      horizonBaseFeeStroops: horizon.baseFeeStroops,
      prepaidBalancePi: body.prepaidBalancePi ?? '0',
      preferredMicroMode:
        body.preferredMicroMode === 'x402_batch_voucher' ? 'x402_batch_voucher' : 'prepaid_credit',
    });
    const xdrSpec = buildServerXdrTxSpec({
      destinationPublicKey: body.destinationPublicKey,
      amountPi: routing.onChainEligible ? routing.pricePi : routing.recommendedTopupPackPi ?? '0.1',
      horizonBaseFeeStroops: horizon.baseFeeStroops,
      memo: body.memo || 'foresight-route-xdr',
    });
    return NextResponse.json({
      verified: true,
      priceSource: catalogMatch ? 'server_catalog' : 'developer_custom_pi_quote',
      horizon,
      routing,
      xdrSpec,
    });
  }

  // Protected state-changing micro-routing routes require verified Pi identity + idempotency key
  const token = extractBearerToken(req.headers.get('authorization'));
  const user = await verifyPiBearerIdentity(token);
  if (!user) {
    return NextResponse.json(
      {
        error: 'Verified Pi Bearer authentication (/v2/me) is required to charge prepaid balance or issue x402 vouchers.',
        code: 'pi_auth_required',
      },
      { status: 401 }
    );
  }

  if (!isValidIdempotencyKey(body.idempotencyKey)) {
    return NextResponse.json(
      { error: 'A valid idempotencyKey (8-128 alphanumeric/hyphen/colon chars) is required.' },
      { status: 400 }
    );
  }
  const idemKey = body.idempotencyKey as string;
  const store = getV1RuntimeStore();
  const replayKey = `${action}:${user.uid}:${idemKey}`;
  const cached = store.processedIdempotency.get(replayKey);
  if (cached) {
    return NextResponse.json({ ...cached, idempotent: true });
  }

  const routing = routeTransactionByPrice({
    pricePi: effectivePriceRaw,
    horizonBaseFeeStroops: horizon.baseFeeStroops,
    preferredMicroMode: action === 'issue_x402_voucher' ? 'x402_batch_voucher' : 'prepaid_credit',
  });

  if (routing.onChainEligible) {
    return NextResponse.json(
      {
        error: 'Amounts >= 0.01 Pi must execute directly via Pi.createPayment on-chain flow.',
        route: routing.route,
      },
      { status: 409 }
    );
  }

  if (action === 'prepaid_debit') {
    const rpcRes = await supabaseServiceRest<Record<string, unknown>>(
      'rpc/charge_micro_service_from_prepaid',
      {
        method: 'POST',
        body: JSON.stringify({
          p_user_uid: user.uid,
          p_creator_uid: catalogMatch?.creatorHandle ?? 'foresight_core',
          p_asset_slug: body.assetSlug ?? 'custom_micro_service',
          p_amount_pi: routing.pricePi,
          p_idempotency_key: idemKey,
        }),
      }
    );

    if (rpcRes.ok && rpcRes.data) {
      const responsePayload = {
        status: 'debited_from_prepaid_ledger',
        persistenceMode: 'supabase',
        userUid: user.uid,
        horizonBaseFeeStroops: horizon.baseFeeStroops,
        routing,
        ledgerResult: rpcRes.data,
      };
      store.processedIdempotency.set(replayKey, responsePayload);
      return NextResponse.json(responsePayload);
    }

    if (rpcRes.migrationPending) {
      return NextResponse.json(
        {
          error:
            'Prepaid credit ledger migration (20261123010000_v1_fee_router_marketplace_governance.sql) has not been applied to Supabase yet.',
          code: 'migration_pending',
          recommendedTopupPackPi: routing.recommendedTopupPackPi,
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        error:
          (rpcRes.data as { message?: string } | null)?.message ||
          'Insufficient prepaid balance or prepaid debit rejected by private ledger.',
        recommendedTopupPlanId: routing.recommendedTopupPackPi === '1' ? 'prepaid_topup_1_0' : 'prepaid_topup_0_1',
      },
      { status: 402 }
    );
  }

  if (action === 'issue_x402_voucher') {
    const voucherPayload = {
      scheme: 'x402-v2-batch-voucher',
      network: 'Pi Testnet',
      payerUid: user.uid,
      assetSlug: body.assetSlug ?? 'custom_micro_service',
      amountPi: routing.pricePi,
      amountStroops: routing.priceStroops,
      horizonBaseFeeStroops: horizon.baseFeeStroops,
      batchThresholdPi: routing.batchThresholdPi,
      operationsPerBatch: routing.operationsPerBatch,
      idempotencyKey: idemKey,
      issuedAtUtc: new Date().toISOString(),
    };
    const voucherDigest = sha256Hex(voucherPayload);

    const responsePayload = {
      status: 'x402_batch_voucher_queued',
      settlementNote: 'Off-chain batch voucher queued; settles on-chain automatically when reaching batch threshold or withdrawal.',
      voucher: { ...voucherPayload, voucherDigest },
      routing,
    };
    store.processedIdempotency.set(replayKey, responsePayload);
    return NextResponse.json(responsePayload);
  }

  return NextResponse.json({ error: 'Unsupported fee-router action.' }, { status: 400 });
}

import { normalizeHorizonInt, stroopsToPi } from './pi-fee.mjs';

export const STROOPS_PER_PI = 10_000_000n;
export const ONCHAIN_MIN_PI = '0.01';
export const ONCHAIN_MIN_STROOPS = 100_000n;
export const DEFAULT_PREPAID_PACKS_PI = Object.freeze(['0.1', '1']);

/**
 * Parses a decimal Pi string (up to 7 decimal places) into positive integer stroops (BigInt).
 * Throws TypeError / RangeError on malformed, zero, negative, or >7-decimal values.
 * @param {string | number} value
 * @returns {bigint}
 */
export function piDecimalToStroops(value) {
  const raw = typeof value === 'number' ? value.toFixed(7) : typeof value === 'string' ? value.trim() : '';
  if (!/^\d+(?:\.\d{1,7})?$/.test(raw)) {
    throw new TypeError('Pi amount must be a positive decimal with at most 7 fractional digits');
  }
  const [wholePart, fracPart = ''] = raw.split('.');
  const stroops = BigInt(wholePart) * STROOPS_PER_PI + BigInt(fracPart.padEnd(7, '0'));
  if (stroops <= 0n) {
    throw new RangeError('Pi amount must be greater than zero (minimum 0.0000001 Pi)');
  }
  return stroops;
}

/**
 * Safe variant returning null instead of throwing for request validation.
 * @param {string | number | null | undefined} value
 * @returns {bigint | null}
 */
export function parsePiStroopsSafe(value) {
  if (typeof value === 'number' && (!Number.isFinite(value) || value <= 0)) {
    return null;
  }
  if (typeof value === 'string' && value.trim().length > 32) {
    return null;
  }
  try {
    const raw =
      typeof value === 'number'
        ? value.toFixed(7).replace(/\.?0+$/, (m) => (m.startsWith('.') ? '' : m))
        : typeof value === 'string'
        ? value.trim()
        : '';
    return piDecimalToStroops(raw);
  } catch {
    return null;
  }
}

/**
 * Validates idempotency keys passed for prepaid charges, vouchers, and governance actions.
 * @param {unknown} value
 * @returns {boolean}
 */
export function isValidIdempotencyKey(value) {
  return typeof value === 'string' && /^[A-Za-z0-9:_-]{8,128}$/.test(value);
}

/**
 * Automatically routes a Pi-denominated payment or micro-rental based on the requested price
 * and live Horizon base_fee_in_stroops.
 *
 * Rules enforced:
 * 1. On-chain minimum payment is 0.01 Pi (100,000 stroops). Users/wallets may raise fees, never lower below minimum.
 * 2. Pi.createPayment takes NO custom fee parameter (wallet enforces fee at signing time).
 * 3. Any price < 0.01 Pi (including developer micro-prices like 0.0001 or 0.0000021 Pi) is routed
 *    automatically off-chain via prepaid credit balance (funded in 0.1 / 1 Pi packs) or x402 batch vouchers.
 * 4. Server-constructed Stellar XDR tx specs always pass { fee: liveBaseFeeStroops } dynamically.
 *
 * @param {{
 *   pricePi: string | number;
 *   horizonBaseFeeStroops?: string | number | null;
 *   prepaidBalancePi?: string | number | null;
 *   preferredMicroMode?: 'prepaid_credit' | 'x402_batch_voucher';
 * }} params
 */
export function routeTransactionByPrice({
  pricePi,
  horizonBaseFeeStroops = '100000',
  prepaidBalancePi = '0',
  preferredMicroMode = 'prepaid_credit',
}) {
  const priceStroops = piDecimalToStroops(pricePi);
  const normalizedHorizonFee = normalizeHorizonInt(horizonBaseFeeStroops) ?? '100000';
  const liveBaseFeeStroops = BigInt(normalizedHorizonFee);
  const effectiveFeeFloorStroops =
    liveBaseFeeStroops > ONCHAIN_MIN_STROOPS ? liveBaseFeeStroops : ONCHAIN_MIN_STROOPS;

  let prepaidStroops = 0n;
  if (prepaidBalancePi !== null && prepaidBalancePi !== undefined && String(prepaidBalancePi).trim() !== '0' && String(prepaidBalancePi).trim() !== '') {
    prepaidStroops = parsePiStroopsSafe(prepaidBalancePi) ?? 0n;
  }

  const pricePiNormalized = stroopsToPi(priceStroops.toString());
  const estimatedBaseFeePi = stroopsToPi(effectiveFeeFloorStroops.toString());
  const prepaidBalanceNormalized = stroopsToPi(prepaidStroops.toString());

  if (priceStroops >= ONCHAIN_MIN_STROOPS) {
    const totalWithFeeStroops = priceStroops + effectiveFeeFloorStroops;
    const feePct = Number(((Number(effectiveFeeFloorStroops) / Number(priceStroops)) * 100).toFixed(2));
    return {
      route: /** @type {const} */ ('direct_onchain'),
      onChainEligible: true,
      pricePi: pricePiNormalized,
      priceStroops: priceStroops.toString(),
      onChainMinimumPi: ONCHAIN_MIN_PI,
      onChainMinimumStroops: ONCHAIN_MIN_STROOPS.toString(),
      estimatedBaseFeeStroops: effectiveFeeFloorStroops.toString(),
      estimatedBaseFeePi,
      totalEstimatedUserOutflowPi: stroopsToPi(totalWithFeeStroops.toString()),
      feeToPricePct: feePct,
      executionMethod: 'Pi.createPayment',
      piCreatePaymentAcceptsFeeParam: false,
      walletFeePolicy: 'user_cannot_reduce_below_minimum_only_raise',
      prepaidBalancePi: prepaidBalanceNormalized,
      prepaidSufficient: false,
      recommendedTopupPackPi: null,
      batchThresholdPi: null,
      operationsPerBatch: '1',
      overheadAtBatchPct: feePct,
      xdrBuilderFeeOption: { fee: effectiveFeeFloorStroops.toString() },
    };
  }

  // Micro-price (< 0.01 Pi): compute off-chain routing, batch thresholds, and fee savings
  const prepaidSufficient = prepaidStroops >= priceStroops;
  const route =
    preferredMicroMode === 'x402_batch_voucher'
      ? /** @type {const} */ ('x402_batch_voucher')
      : prepaidSufficient
      ? /** @type {const} */ ('prepaid_credit_debit')
      : /** @type {const} */ ('prepaid_topup_required');

  // Minimum viable batch target: 0.1 Pi (10% gas) or 1 Pi (1% gas)
  const batchTargetPi = priceStroops <= 1_000n ? '0.1' : '0.1';
  const batchTargetStroops = piDecimalToStroops(batchTargetPi);
  const operationsPerBatch = (batchTargetStroops + priceStroops - 1n) / priceStroops;
  const directOverheadMultiplier = Math.max(1, Math.round(Number(effectiveFeeFloorStroops) / Number(priceStroops)));
  const overheadAtBatchPct = Number(
    ((Number(effectiveFeeFloorStroops) / Number(batchTargetStroops)) * 100).toFixed(2)
  );
  const recommendedTopupPackPi = priceStroops * 1000n > 1_000_000n ? '1' : '0.1';

  return {
    route,
    onChainEligible: false,
    pricePi: pricePiNormalized,
    priceStroops: priceStroops.toString(),
    onChainMinimumPi: ONCHAIN_MIN_PI,
    onChainMinimumStroops: ONCHAIN_MIN_STROOPS.toString(),
    estimatedBaseFeeStroops: effectiveFeeFloorStroops.toString(),
    estimatedBaseFeePi,
    totalEstimatedUserOutflowPi: pricePiNormalized,
    feeToPricePct: directOverheadMultiplier * 100,
    directOnChainFeeMultiplier: directOverheadMultiplier,
    executionMethod:
      route === 'x402_batch_voucher'
        ? 'x402_batch_voucher_ledger'
        : 'prepaid_credit_ledger',
    piCreatePaymentAcceptsFeeParam: false,
    walletFeePolicy: 'onchain_deferred_to_batch_topup_or_settlement',
    prepaidBalancePi: prepaidBalanceNormalized,
    prepaidSufficient,
    recommendedTopupPackPi,
    batchThresholdPi: batchTargetPi,
    operationsPerBatch: operationsPerBatch.toString(),
    overheadAtBatchPct,
    xdrBuilderFeeOption: { fee: effectiveFeeFloorStroops.toString() },
  };
}

/**
 * Builds deterministic server-side Stellar/Horizon TransactionBuilder fee & op parameters
 * without touching private keys or claiming signed submission.
 *
 * @param {{
 *   sourcePublicKey?: string;
 *   destinationPublicKey?: string;
 *   amountPi: string | number;
 *   horizonBaseFeeStroops?: string | number | null;
 *   memo?: string;
 * }} params
 */
export function buildServerXdrTxSpec({
  sourcePublicKey = 'GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF',
  destinationPublicKey = 'GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF',
  amountPi,
  horizonBaseFeeStroops = '100000',
  memo = 'foresight-batch-settle',
}) {
  const amountStroops = piDecimalToStroops(amountPi);
  const feeStroops = normalizeHorizonInt(horizonBaseFeeStroops) ?? '100000';
  const safeBaseFee = BigInt(feeStroops) >= ONCHAIN_MIN_STROOPS ? BigInt(feeStroops) : ONCHAIN_MIN_STROOPS;
  const sanitizedMemo = String(memo || 'foresight-batch').slice(0, 28);

  return {
    networkPassphrase: 'Pi Testnet',
    horizonSource: 'https://api.testnet.minepi.com/ledgers?order=desc&limit=1',
    builderOptions: {
      fee: safeBaseFee.toString(),
      memo: sanitizedMemo,
      timeoutSeconds: 60,
    },
    operation: {
      type: 'payment',
      asset: 'native_pi',
      source: sourcePublicKey,
      destination: destinationPublicKey,
      amountPi: stroopsToPi(amountStroops.toString()),
      amountStroops: amountStroops.toString(),
    },
    hardcodedFeeUsed: false,
    signedByServer: false,
    codeSnippet: `const ledger = await fetch("https://api.testnet.minepi.com/ledgers?order=desc&limit=1").then(r => r.json());\nconst baseFee = String(ledger._embedded.records[0].base_fee_in_stroops);\nconst tx = new StellarSdk.TransactionBuilder(sourceAccount, {\n  fee: baseFee,\n  networkPassphrase: "Pi Testnet",\n}).addOperation(StellarSdk.Operation.payment({\n  destination: "${destinationPublicKey.slice(0, 8)}...",\n  asset: StellarSdk.Asset.native(),\n  amount: "${stroopsToPi(amountStroops.toString())}",\n})).setTimeout(60).build();`,
  };
}

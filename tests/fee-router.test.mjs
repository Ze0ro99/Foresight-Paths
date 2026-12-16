import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ONCHAIN_MIN_PI,
  buildServerXdrTxSpec,
  isValidIdempotencyKey,
  parsePiStroopsSafe,
  piDecimalToStroops,
  routeTransactionByPrice,
} from '../lib/fee-router.mjs';

test('piDecimalToStroops converts Pi decimals down to 1 stroop accurately without floats', () => {
  assert.equal(ONCHAIN_MIN_PI, '0.01');
  assert.equal(piDecimalToStroops('0.0000001'), 1n);
  assert.equal(piDecimalToStroops('0.0000021'), 21n);
  assert.equal(piDecimalToStroops('0.0001'), 1000n);
  assert.equal(piDecimalToStroops('0.01'), 100000n);
  assert.equal(piDecimalToStroops('1'), 10000000n);

  for (const invalid of ['0', '-0.1', '0.00000001', 'abc', '', '1e-4']) {
    assert.throws(() => piDecimalToStroops(invalid));
    assert.equal(parsePiStroopsSafe(invalid), null);
  }
});

test('routes >= 0.01 Pi directly on-chain with Pi.createPayment policy and dynamic Horizon fee', () => {
  const routed = routeTransactionByPrice({
    pricePi: '0.05',
    horizonBaseFeeStroops: '100000',
  });
  assert.equal(routed.route, 'direct_onchain');
  assert.equal(routed.onChainEligible, true);
  assert.equal(routed.executionMethod, 'Pi.createPayment');
  assert.equal(routed.piCreatePaymentAcceptsFeeParam, false);
  assert.equal(routed.estimatedBaseFeePi, '0.01');
  assert.equal(routed.totalEstimatedUserOutflowPi, '0.06');

  // Elevated Horizon fee updates dynamically
  const congested = routeTransactionByPrice({
    pricePi: '0.01',
    horizonBaseFeeStroops: '250000',
  });
  assert.equal(congested.estimatedBaseFeeStroops, '250000');
  assert.equal(congested.estimatedBaseFeePi, '0.025');
  assert.equal(congested.xdrBuilderFeeOption.fee, '250000');
});

test('routes < 0.01 Pi micro-prices off-chain via prepaid credit or x402 batch vouchers', () => {
  const topupReq = routeTransactionByPrice({
    pricePi: '0.0000021',
    horizonBaseFeeStroops: '100000',
    prepaidBalancePi: '0',
    preferredMicroMode: 'prepaid_credit',
  });
  assert.equal(topupReq.onChainEligible, false);
  assert.equal(topupReq.route, 'prepaid_topup_required');
  assert.equal(topupReq.recommendedTopupPackPi, '0.1');

  const debited = routeTransactionByPrice({
    pricePi: '0.0001',
    horizonBaseFeeStroops: '100000',
    prepaidBalancePi: '0.1',
    preferredMicroMode: 'prepaid_credit',
  });
  assert.equal(debited.route, 'prepaid_credit_debit');
  assert.equal(debited.prepaidSufficient, true);
  assert.equal(debited.operationsPerBatch, '1000');

  const voucher = routeTransactionByPrice({
    pricePi: '0.0001',
    horizonBaseFeeStroops: '100000',
    preferredMicroMode: 'x402_batch_voucher',
  });
  assert.equal(voucher.route, 'x402_batch_voucher');
  assert.equal(voucher.executionMethod, 'x402_batch_voucher_ledger');
});

test('buildServerXdrTxSpec binds live Horizon fee dynamically without signing', () => {
  const spec = buildServerXdrTxSpec({
    amountPi: '0.1',
    horizonBaseFeeStroops: '150000',
    memo: 'test-batch',
  });
  assert.equal(spec.builderOptions.fee, '150000');
  assert.equal(spec.hardcodedFeeUsed, false);
  assert.equal(spec.signedByServer, false);
  assert.ok(spec.codeSnippet.includes('base_fee_in_stroops'));
});

test('validates idempotency keys strictly', () => {
  assert.equal(isValidIdempotencyKey('idem_abc12345'), true);
  assert.equal(isValidIdempotencyKey('short'), false);
  assert.equal(isValidIdempotencyKey('bad space key 123'), false);
});

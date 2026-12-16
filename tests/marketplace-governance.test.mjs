import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AUTHORITATIVE_MARKETPLACE_CATALOG,
  computeStage1RentalSplit,
  deriveRiskBundlesFromSignals,
  recommendMarketplaceAssets,
} from '../lib/marketplace-catalog.mjs';
import { evaluateSystemTelemetryAndProposals } from '../lib/governance-engine.mjs';

const BANNED_GCV = /\bgcv\b|314,?159/i;

test('marketplace catalog uses strictly Pi-only pricing and clean split math', () => {
  assert.equal(BANNED_GCV.test(JSON.stringify(AUTHORITATIVE_MARKETPLACE_CATALOG)), false);

  const microSplit = computeStage1RentalSplit('0.0001');
  assert.equal(microSplit.currency, 'PI');
  assert.equal(microSplit.creatorPayablePi, '0.000095');
  assert.equal(microSplit.platformClearingPi, '0.000005');

  const nanoSplit = computeStage1RentalSplit('0.0000021');
  assert.equal(BigInt(nanoSplit.creatorPayableStroops) + BigInt(nanoSplit.platformClearingStroops), 21n);
});

test('marketplace discovery paths support all 5 locales and auto-signal synthesis', () => {
  for (const locale of ['ar', 'en', 'fr', 'id', 'vi']) {
    const recs = recommendMarketplaceAssets({ locale, concern: 'all' });
    assert.ok(recs.length >= 4);
    assert.ok(recs.every((r) => r.title.length > 4 && r.routing.pricePi));

    const autoBundles = deriveRiskBundlesFromSignals(
      [
        {
          id: 'usgs-7',
          title: 'M 6.1 Pacific Ridge',
          source: 'USGS_Seismic',
          locationName: 'Pacific',
          magnitudeOrSeverity: 6.1,
        },
      ],
      { locale }
    );
    assert.equal(autoBundles.length, 1);
    assert.equal(autoBundles[0].origin, 'auto_risk_signal');
    assert.equal(autoBundles[0].visibility, 'votable');
  }
});

test('governance monitor auto-generates Horizon optimization proposal on fee/latency spike', () => {
  const elevated = evaluateSystemTelemetryAndProposals({
    horizonStatus: 'connected',
    horizonBaseFeeStroops: '250000',
    horizonLatencyMs: 2400,
    mcpPaidExecution: 'disabled',
    supabaseReady: true,
    locale: 'en',
  });
  assert.ok(elevated.telemetry.anomalies.includes('horizon_base_fee_spike'));
  assert.ok(elevated.telemetry.anomalies.includes('horizon_high_latency'));
  assert.ok(elevated.proposals.some((p) => p.id === 'auto-horizon-batch-tune'));
  assert.ok(elevated.proposals.some((p) => p.activationTrack === 'pioneer_vote'));
  assert.ok(elevated.proposals.some((p) => p.activationTrack === 'team_urgent'));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  filterKevByQuery,
  normalizeCisaKevCatalog,
  orchestrateEnterpriseContainment,
} from '../lib/cyber-kev.mjs';
import {
  PI_MATH_CONSTANT,
  computeBusinessAndProjectScenario,
  computeDifferentialMarketScenario,
} from '../lib/market-differential.mjs';
import {
  createCustomGovernanceProposal,
  evaluateBlockchainNodeTelemetry,
} from '../lib/governance-engine.mjs';

test('normalizeCisaKevCatalog filters malformed entries and never fabricates CVEs', () => {
  const empty = normalizeCisaKevCatalog(null);
  assert.equal(empty.valid, false);
  assert.equal(empty.totalCount, 0);
  assert.deepEqual(empty.items, []);

  const parsed = normalizeCisaKevCatalog({
    catalogVersion: '2026.11.25',
    dateReleased: '2026-11-25',
    vulnerabilities: [
      {
        cveID: 'cve-2026-41001',
        vendorProject: 'OpenSSL',
        product: 'TLS Engine',
        vulnerabilityName: 'Buffer Overflow in Handshake',
        dateAdded: '2026-11-20',
        knownRansomwareCampaignUse: 'Known',
      },
      {
        cveID: 'NOT-A-CVE',
        vendorProject: 'Bad',
        product: 'Bad',
        vulnerabilityName: 'Should be dropped',
        dateAdded: '2026-11-21',
      },
      {
        cveID: 'CVE-2025-19002',
        vendorProject: 'Nginx',
        product: 'HTTP Router',
        vulnerabilityName: 'Header Smuggling',
        dateAdded: '2026-11-24',
        knownRansomwareCampaignUse: 'Unknown',
      },
    ],
  });

  assert.equal(parsed.valid, true);
  assert.equal(parsed.totalCount, 2);
  assert.equal(parsed.items[0].cveId, 'CVE-2025-19002');
  assert.equal(parsed.items[1].cveId, 'CVE-2026-41001');

  const ransomwareOnly = filterKevByQuery(parsed.items, '', true, 10);
  assert.equal(ransomwareOnly.length, 1);
  assert.equal(ransomwareOnly[0].cveId, 'CVE-2026-41001');
});

test('orchestrateEnterpriseContainment creates 4 defense swarms matching requested scale and honest advisory boundary', () => {
  const mission = orchestrateEnterpriseContainment({
    targetEntity: 'National Commerce Bank',
    domainType: 'bank',
    attackVector: 'ai_ransomware',
    matchingCves: ['CVE-2026-41001'],
    swarmScale: 400,
    locale: 'en',
  });

  assert.equal(mission.swarms.length, 4);
  const sumAgents = mission.swarms.reduce((acc, s) => acc + s.allocatedAgents, 0);
  assert.equal(sumAgents, 400);
  assert.match(mission.advisoryBoundaryNote, /never assumed without an authorized internal asset inventory/i);
  assert.deepEqual(mission.matchedCveAdvisories, ['CVE-2026-41001']);
});

test('computeDifferentialMarketScenario reports honest null bands when spotPrice is missing and sums probabilities to 100%', () => {
  assert.ok(Math.abs(PI_MATH_CONSTANT - Math.PI) < 1e-12);

  const unavailable = computeDifferentialMarketScenario({
    assetId: 'oil',
    spotPrice: null,
    priceSourceStatus: 'source_unavailable',
    change24hPct: 0,
    shockMagnitudePct: 20,
    horizonHours: 72,
    locale: 'en',
  });
  assert.equal(unavailable.spotPrice, null);
  assert.equal(unavailable.projectedBands.upperBand, null);
  assert.equal(unavailable.projectedBands.lowerBand, null);
  assert.equal(
    unavailable.probabilities.crashRiskPct +
      unavailable.probabilities.rallyChancePct +
      unavailable.probabilities.rangeHoldPct,
    100
  );

  const liveGold = computeDifferentialMarketScenario({
    assetId: 'gold',
    spotPrice: 2650,
    priceSourceStatus: 'connected',
    change24hPct: 2.5,
    shockMagnitudePct: 18,
    horizonHours: 48,
    locale: 'ar',
  });
  assert.ok(liveGold.projectedBands.upperBand > 2650);
  assert.ok(liveGold.projectedBands.lowerBand < 2650);
  assert.equal(
    liveGold.probabilities.crashRiskPct +
      liveGold.probabilities.rallyChancePct +
      liveGold.probabilities.rangeHoldPct,
    100
  );
});

test('computeBusinessAndProjectScenario calculates exact payroll, deductions, tax, PnL, and global shock resilience', () => {
  const res = computeBusinessAndProjectScenario({
    specialization: 'business_accounting',
    monthlyRevenue: 100000,
    payrollGross: 20000,
    deductionRatePct: 10,
    taxRatePct: 20,
    inventoryCost: 15000,
    operatingExpenses: 5000,
    globalShockPct: 20,
    ideaTitle: 'Pi Smart Warehouse',
    locale: 'en',
  });

  // netPayroll = 20000 - 2000 = 18000; totalCosts = 18000 + 15000 + 5000 = 38000; gross = 62000; tax = 12400; net = 49600
  assert.equal(res.financials.payrollDeductions, 2000);
  assert.equal(res.financials.netPayrollOutflow, 18000);
  assert.equal(res.financials.grossOperatingProfit, 62000);
  assert.equal(res.financials.estimatedTax, 12400);
  assert.equal(res.financials.netProfitAfterTax, 49600);
  assert.equal(res.financials.profitMarginPct, 49.6);
  assert.equal(res.viabilityStatus, 'resilient');
  assert.ok(res.stressTest.stressedNetProfit < res.financials.netProfitAfterTax);
  assert.equal(res.suggestedAgentPack.slug, 'treasury-tax-payroll-guard');
});

test('evaluateBlockchainNodeTelemetry and createCustomGovernanceProposal handle Horizon ledgers and community submissions', () => {
  const down = evaluateBlockchainNodeTelemetry([], 500);
  assert.equal(down.nodeSyncStatus, 'unreachable');
  assert.equal(down.loadGrade, 'unavailable');

  const ok = evaluateBlockchainNodeTelemetry(
    [
      {
        sequence: 810004,
        protocol_version: 21,
        successful_transaction_count: 18,
        failed_transaction_count: 2,
        operation_count: 45,
        closed_at: '2026-11-25T10:00:10Z',
      },
      {
        sequence: 810003,
        protocol_version: 21,
        successful_transaction_count: 20,
        failed_transaction_count: 0,
        operation_count: 40,
        closed_at: '2026-11-25T10:00:05Z',
      },
    ],
    220
  );
  assert.equal(ok.nodeSyncStatus, 'synced_testnet');
  assert.equal(ok.latestSequence, '810004');
  assert.equal(ok.totalTransactionsSampled, 40);
  assert.equal(ok.failedTransactionsSampled, 2);
  assert.equal(ok.failureRatePct, 5);
  assert.equal(ok.avgCloseSeconds, 5);
  assert.equal(ok.loadGrade, 'steady');

  const badProp = createCustomGovernanceProposal({ title: 'ab', summary: 'too short' });
  assert.equal(badProp.valid, false);

  const goodProp = createCustomGovernanceProposal({
    title: 'Add Horizon Block Delay Guard',
    summary: 'Monitors Testnet ledger intervals and raises batch floor automatically if close intervals exceed 10 seconds.',
    kind: 'node_optimization',
    activationTrack: 'pioneer_vote',
  });
  assert.equal(goodProp.valid, true);
  assert.equal(goodProp.proposal.origin, 'community_submission');
  assert.equal(goodProp.proposal.status, 'voting');
});

test('scrypt Team Console passcode derivation and verification round-trip safely', () => {
  const passcode = 'team-secret-pass-2026';
  const saltHex = crypto.randomBytes(16).toString('hex');
  const hashHex = crypto.scryptSync(passcode, saltHex, 64).toString('hex');

  const expected = Buffer.from(hashHex, 'hex');
  const validDerived = crypto.scryptSync(passcode, saltHex, 64);
  const wrongDerived = crypto.scryptSync('wrong-password-123', saltHex, 64);

  assert.equal(crypto.timingSafeEqual(expected, validDerived), true);
  assert.equal(crypto.timingSafeEqual(expected, wrongDerived), false);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PORTAL_SPECS,
  applyAgentRatingToLeaderboard,
  calculateChatTranslationSubscription,
  compute4DHologramMetrics,
  computeEqualTeamSplit,
  evaluateScenarioAnalysis,
  getLinkSentinelGuidance,
  scrubSensitiveData,
  type EconomyProfileEntry,
} from './portal-ecosystem';

test('PORTAL_SPECS defines all 9 distinct specialist repositories', () => {
  assert.equal(PORTAL_SPECS.length, 9);
  const ids = new Set(PORTAL_SPECS.map((p) => p.id));
  const repos = new Set(PORTAL_SPECS.map((p) => p.repository));
  assert.equal(ids.size, 9);
  assert.equal(repos.size, 9);
  const wallet = PORTAL_SPECS.find((p) => p.id === 'pfo-wallet');
  assert.equal(wallet?.deploymentStatus, 'testnet-wallet-deployment-ready');
  assert.ok(wallet?.testnetDeploymentUrl?.includes('pfo-wallet-testnet-portal'));
});

test('calculateChatTranslationSubscription prices 0.000001 Pi/day and clamps 1..1000 days', () => {
  const oneDay = calculateChatTranslationSubscription(1);
  assert.equal(oneDay.days, 1);
  assert.equal(oneDay.dailyRatePi, '0.000001');
  assert.equal(oneDay.totalStroops, '10');
  assert.equal(oneDay.totalPi, '0.000001');
  assert.equal(oneDay.isolatedFromMainSubscription, true);

  const thousandDays = calculateChatTranslationSubscription(1000);
  assert.equal(thousandDays.days, 1000);
  assert.equal(thousandDays.totalStroops, '10000');
  assert.equal(thousandDays.totalPi, '0.001');

  const clampedLow = calculateChatTranslationSubscription(-5);
  assert.equal(clampedLow.days, 1);

  const clampedHigh = calculateChatTranslationSubscription(9999);
  assert.equal(clampedHigh.days, 1000);
});

test('computeEqualTeamSplit preserves exact stroops sum across all team members', () => {
  const split = computeEqualTeamSplit('1.0000001', ['Ali', 'Nora', 'Tariq']);
  assert.equal(split.memberCount, 3);
  assert.equal(split.totalStroops, '10000001');
  const sum = split.shares.reduce((acc, s) => acc + BigInt(s.shareStroops), BigInt(0));
  assert.equal(sum, BigInt(10000001));
  // First 2 members get +1 remainder stroop each (10000001 % 3 = 2)
  assert.equal(split.shares[0].shareStroops, '3333334');
  assert.equal(split.shares[1].shareStroops, '3333334');
  assert.equal(split.shares[2].shareStroops, '3333333');
});

test('scrubSensitiveData redacts emails, tokens, keys, IPs, and Stellar seeds', () => {
  const raw =
    'Contact admin@foresight.io at +1-555-234-5678 from 192.168.1.44 with AIzaSyAbCdEfGhIjKlMnOpQrStUvWxYz123456';
  const res = scrubSensitiveData(raw);
  assert.ok(res.redactionsCount >= 4);
  assert.doesNotMatch(res.scrubbed, /admin@foresight\.io/);
  assert.doesNotMatch(res.scrubbed, /192\.168\.1\.44/);
  assert.doesNotMatch(res.scrubbed, /AIzaSy/);
});

test('compute4DHologramMetrics returns 4 labeled channels synced to timeSlice W', () => {
  const snap = compute4DHologramMetrics(35, 1.5, 100_000);
  assert.equal(snap.timeSlice, 35);
  assert.equal(snap.channels.length, 4);
  assert.deepEqual(
    snap.channels.map((c) => c.id),
    [
      'turquoise_received_shield',
      'purple_mined_p2p',
      'green_migrated_monitored',
      'multicolor_market_velocity',
    ]
  );
  assert.ok(snap.networkQualityScore >= 45 && snap.networkQualityScore <= 99);
});

test('evaluateScenarioAnalysis splits realized and unrealized probabilities to 100%', () => {
  const evalRes = evaluateScenarioAnalysis(
    'Analyze maritime supply chain disruption impact on energy corridors',
    'geopolitics',
    3
  );
  assert.equal(evalRes.realizedPct + evalRes.unrealizedPct, 100);
  assert.ok(evalRes.indicatorAlignmentScore >= 25);
});

test('getLinkSentinelGuidance provides timing cadence and Pi-aware directives', () => {
  const piPlan = getLinkSentinelGuidance('https://wallet.pinet.com', 10);
  assert.equal(piPlan.cadenceMinutes, 10);
  assert.match(piPlan.executionAgent, /Compliance/i);
});

test('applyAgentRatingToLeaderboard recalculates rating average, reputation, and sorts ranking', () => {
  const seed: EconomyProfileEntry[] = [
    {
      id: 'a1',
      handle: '@CreatorAlpha',
      agentTitle: 'KevGuard Agent',
      pricePi: '0.02',
      ratingAvg: 4.5,
      ratingCount: 4,
      reputationPoints: 450,
      pfosEarned: 80,
      achievements: [],
    },
    {
      id: 'a2',
      handle: '@CreatorBeta',
      agentTitle: 'HorizonPulse',
      pricePi: '0.01',
      ratingAvg: 4.9,
      ratingCount: 5,
      reputationPoints: 495,
      pfosEarned: 110,
      achievements: [],
    },
  ];

  const next = applyAgentRatingToLeaderboard(seed, 'a1', 5);
  assert.equal(next[0].id, 'a1'); // 450 + 75 = 525 > 495
  assert.equal(next[0].reputationPoints, 525);
  assert.ok(next[0].achievements.includes('500+ Rep Guardian'));
});

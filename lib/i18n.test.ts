import test from 'node:test';
import assert from 'node:assert/strict';
import { AppLocale } from './types';
import {
  LOCALE_OPTIONS,
  UI_COPY,
  getEpistemicCopy,
  getHypothesisCopy,
  getPlatformCopy,
  getQKeyCopy,
  getRegionLabel,
  getReliabilityCopy,
  getScenarioCopy,
  getSectorCopy,
  getThreatCopy,
  getTrackCopy,
  getEncryptedNodeCopy,
  localizeEvent,
  localizeGovernanceProposal,
  localizeMarker,
} from './i18n';
import {
  HACKATHON_BLUEPRINT_DOCS_I18N,
  PI_REALITY_VS_MYTH_I18N,
} from './i18n-data';
import { SEED_EVENTS, SEMIOTIC_MARKERS } from './seed-data';
import {
  INITIAL_GOVERNANCE_PROPOSALS,
  analyzeThreatAndGenerateBundle,
  computeFeeEconomicsStrategies,
} from './pi-ecosystem-engine';
import { ENCRYPTED_MAP_NODES } from './world-monitor-engine';
import {
  buildFullScenarioDossier,
  buildTrajectoryGraph,
  computePiTrajectoryMetrics,
  computeScenarioProbabilities,
  evaluateACHMatrix,
  generateFilmBeatFromEvent,
  generateNextForecasts,
} from './trajectory-engine';

const ALL_LOCALES: AppLocale[] = ['ar', 'en', 'fr', 'id', 'vi'];
const BANNED_PATTERN = /\bgcv\b|314,?159/i;

test('LOCALE_OPTIONS exposes all 5 locales with proper dir attributes', () => {
  assert.equal(LOCALE_OPTIONS.length, 5);
  assert.equal(LOCALE_OPTIONS.find((l) => l.code === 'ar')?.dir, 'rtl');
  for (const code of ['en', 'fr', 'id', 'vi'] as AppLocale[]) {
    assert.equal(LOCALE_OPTIONS.find((l) => l.code === code)?.dir, 'ltr');
  }
});

test('UI_COPY and helper accessors return non-empty localized copy for all 5 locales', () => {
  for (const locale of ALL_LOCALES) {
    assert.ok(UI_COPY[locale].brandTitle.length > 5);
    assert.ok(UI_COPY[locale].backendModalTitle.length > 5);
    assert.ok(UI_COPY[locale].tabWorkbench.length > 5);
    assert.ok(getScenarioCopy('adaptation', locale).title.length > 2);
    assert.ok(getSectorCopy('finance', locale).length > 2);
    assert.ok(getTrackCopy('semiotics', locale).length > 2);
    assert.ok(getThreatCopy('bgp_spof', locale).shortLabel.length > 2);
    assert.ok(getPlatformCopy('cloud_routing', locale).shortLabel.length > 2);
    assert.ok(getHypothesisCopy('cyber_attack', locale).label.length > 2);
    assert.ok(getReliabilityCopy('A1', locale).length > 2);
    assert.ok(getEpistemicCopy('documented', locale).label.length > 2);
    const qKey = getQKeyCopy('trump_era', locale);
    assert.equal(typeof qKey.label, 'string');
    assert.ok(qKey.label.length > 2);
    assert.equal(typeof qKey.examples, 'string');
    assert.ok(getRegionLabel('global', locale).length > 2);
  }
});

test('localizeEvent, localizeMarker, localizeGovernanceProposal, and getEncryptedNodeCopy translate away Arabic defaults for non-ar locales', () => {
  const sampleEvent = SEED_EVENTS[0];
  const sampleMarker = SEMIOTIC_MARKERS[0];
  const sampleProposal = INITIAL_GOVERNANCE_PROPOSALS[0];
  const sampleNode = ENCRYPTED_MAP_NODES[0];

  for (const locale of ['en', 'fr', 'id', 'vi'] as AppLocale[]) {
    const locEv = localizeEvent(sampleEvent, locale);
    assert.notEqual(locEv.title, sampleEvent.title);
    assert.notEqual(locEv.summary, sampleEvent.summary);

    const locMk = localizeMarker(sampleMarker, locale);
    assert.notEqual(locMk.title, sampleMarker.title);

    const locProp = localizeGovernanceProposal(sampleProposal, locale);
    assert.notEqual(locProp.title, sampleProposal.title);

    const locNode = getEncryptedNodeCopy(sampleNode, locale);
    assert.ok(locNode.title.length > 3);
    assert.ok(locNode.infraFact.length > 5);
  }
});

test('trajectory, film beats, dossiers, and Pi ecosystem outputs support all 5 locales without banned GCV/314159 claims', () => {
  const probs = computeScenarioProbabilities(SEED_EVENTS);
  const mathMetrics = computePiTrajectoryMetrics(SEED_EVENTS, SEMIOTIC_MARKERS, probs);
  const ach = evaluateACHMatrix(SEED_EVENTS);

  for (const locale of ALL_LOCALES) {
    const localizedEvents = SEED_EVENTS.map((ev) => localizeEvent(ev, locale));
    const forecasts = generateNextForecasts(localizedEvents, probs, mathMetrics, locale);
    assert.ok(forecasts.length >= 2);

    const graph = buildTrajectoryGraph(localizedEvents, localizedEvents[0].id, forecasts, locale);
    assert.ok(graph.nodes.length >= localizedEvents.length);

    const beat = generateFilmBeatFromEvent(localizedEvents[0], probs, 1, locale);
    assert.ok(beat.title.length > 4);

    const dossier = buildFullScenarioDossier(
      { kind: 'event', id: localizedEvents[0].id },
      localizedEvents,
      forecasts,
      probs,
      ach,
      mathMetrics,
      locale
    );
    assert.ok(dossier && dossier.stages.length === 3);

    const strategies = computeFeeEconomicsStrategies(locale);
    assert.ok(strategies.length >= 3);

    const bundle = analyzeThreatAndGenerateBundle(
      {
        title: 'Cross-border gateway probe',
        threatCategory: 'web_exploit',
        severity: 8,
        probabilityPct: 65,
        dependencyFactor: 7,
        estimatedUsdCost: 900,
        piUsdMedianPrice: 0.62,
        oracleSpreadPct: 1.9,
      },
      locale
    );
    assert.ok(bundle.precautionarySteps.length >= 3);

    const docsText = JSON.stringify(HACKATHON_BLUEPRINT_DOCS_I18N[locale]);
    const mythText = JSON.stringify(PI_REALITY_VS_MYTH_I18N[locale]);
    assert.equal(BANNED_PATTERN.test(docsText), false, `Banned GCV/314159 string found in docs for ${locale}`);
    assert.equal(BANNED_PATTERN.test(mythText), false, `Banned GCV/314159 string found in myth reality for ${locale}`);
  }
});

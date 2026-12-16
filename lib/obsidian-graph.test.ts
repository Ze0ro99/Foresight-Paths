import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildObsidianKnowledgeGraph,
  dispatchMultiAgentTeam,
  getConnectedCluster,
} from './obsidian-graph';
import { SEED_EVENTS } from './seed-data';

test('buildObsidianKnowledgeGraph builds connected vault nodes with backlinks', () => {
  const graph = buildObsidianKnowledgeGraph({
    events: SEED_EVENTS.slice(0, 3),
    globalSignals: [],
    probabilities: {
      adaptation: 52,
      fragmentation: 31,
      fragility: 17,
      dominant: 'adaptation',
      resilienceIndex: 74,
      disinfoPressure: 22,
      contagionRiskBps: 18,
    },
    locale: 'ar',
  });

  assert.ok(graph.nodes.length >= 10);
  assert.ok(graph.edges.length >= 8);
  assert.ok(graph.coherenceScore >= 55 && graph.coherenceScore <= 99);
  assert.ok(graph.nodes.every((n) => n.x >= 0 && n.x <= graph.width));
  assert.ok(graph.nodes.every((n) => n.y >= 0 && n.y <= graph.height));
  assert.ok(graph.nodes.some((n) => n.backlinksCount >= 2));
});

test('getConnectedCluster isolates direct neighbors and connecting edges', () => {
  const graph = buildObsidianKnowledgeGraph({
    events: SEED_EVENTS.slice(0, 2),
    globalSignals: [],
    probabilities: {
      adaptation: 45,
      fragmentation: 35,
      fragility: 20,
      dominant: 'adaptation',
      resilienceIndex: 68,
      disinfoPressure: 26,
      contagionRiskBps: 24,
    },
    locale: 'en',
  });

  const cluster = getConnectedCluster(graph, 'sc-containment');
  assert.ok(cluster.neighborIds.has('sc-containment'));
  assert.ok(cluster.connectedEdges.length >= 2);
  for (const edge of cluster.connectedEdges) {
    assert.ok(edge.source === 'sc-containment' || edge.target === 'sc-containment');
  }
});

test('dispatchMultiAgentTeam coordinates 4 complementary specialist agents', () => {
  const graph = buildObsidianKnowledgeGraph({
    events: SEED_EVENTS.slice(0, 2),
    globalSignals: [],
    probabilities: {
      adaptation: 48,
      fragmentation: 34,
      fragility: 18,
      dominant: 'adaptation',
      resilienceIndex: 70,
      disinfoPressure: 24,
      contagionRiskBps: 20,
    },
    locale: 'en',
  });

  const cyberNode = graph.nodes.find((n) => n.id === 'cy-kev-shield');
  assert.ok(cyberNode);
  const plan = dispatchMultiAgentTeam(cyberNode, 'en');
  assert.equal(plan.agents.length, 4);
  assert.equal(plan.recommendedHorizonHours, 6);
  assert.ok(plan.agents.some((a) => a.agentId === 'data-scrubber'));
});

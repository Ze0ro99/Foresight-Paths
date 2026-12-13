import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeAgentActivityRuns } from '../lib/agent-activity-flow.mjs';

test('normalizes saved Testnet agent runs newest first', () => {
  const runs = [
    { id: 'old', agent_id: 'agent-1', run_status: 'completed', execution_mode: 'simulation', created_at: '2026-12-12T10:00:00Z', result: { summary: 'Older', findings: [{ title: 'A' }], riskScore: 42 } },
    { id: 'new', agent_id: 'agent-1', run_status: 'partial', execution_mode: 'simulation', created_at: '2026-12-13T10:00:00Z', result: { summary: 'Newer', findings: [{ title: 'A' }, { title: 'B' }], riskScore: 0 } },
  ];
  const actual = normalizeAgentActivityRuns(runs, [{ id: 'agent-1', name: 'Threat Watch' }]);
  assert.deepEqual(actual.map((item) => item.id), ['new', 'old']);
  assert.equal(actual[0].agentName, 'Threat Watch');
  assert.equal(actual[0].findingsCount, 2);
  assert.equal(actual[0].riskScore, 0);
});

test('drops malformed rows and enforces a bounded history', () => {
  const runs = [
    { id: '', agent_id: 'agent-1', created_at: '2026-12-13T10:00:00Z' },
    { id: 'bad-date', agent_id: 'agent-1', created_at: 'not-a-date' },
    ...Array.from({ length: 10 }, (_, index) => ({ id: 'run-' + index, agent_id: 'agent-1', created_at: new Date(Date.UTC(2026, 11, 13, 10, index)).toISOString() })),
  ];
  assert.equal(normalizeAgentActivityRuns(runs, [], 5).length, 5);
});

test('rejects invalid risk-score values', () => {
  const runs = [
    { id: 'string', agent_id: 'agent', created_at: '2026-12-13T10:00:00Z', result: { riskScore: '99' } },
    { id: 'range', agent_id: 'agent', created_at: '2026-12-13T09:00:00Z', result: { riskScore: 120 } },
  ];
  assert.deepEqual(normalizeAgentActivityRuns(runs, []).map((item) => item.riskScore), [null, null]);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_GEMINI_MODEL,
  FALLBACK_GEMINI_MODELS,
  getGeminiCandidateModels,
  getGeminiModel,
} from '../lib/gemini-config.mjs';

test('uses the documented default Gemini text model when unconfigured', () => {
  assert.equal(DEFAULT_GEMINI_MODEL, 'gemini-4-hydrogen');
  assert.equal(getGeminiModel({}), 'gemini-4-hydrogen');
  assert.deepEqual(getGeminiCandidateModels({}), ['gemini-4-hydrogen', 'gemini-3.5-flash-lite']);
  assert.ok(FALLBACK_GEMINI_MODELS.includes('gemini-3.5-flash-lite'));
});

test('allows a valid server-side model override and preserves fallback chain', () => {
  assert.equal(getGeminiModel({ GEMINI_MODEL: 'gemini-3.1-pro-preview' }), 'gemini-3.1-pro-preview');
  assert.equal(getGeminiModel({ GEMINI_MODEL: '  gemini-4-hydrogen  ' }), 'gemini-4-hydrogen');
  assert.deepEqual(getGeminiCandidateModels({ GEMINI_MODEL: 'gemini-3.5-flash-lite' }), [
    'gemini-3.5-flash-lite',
    'gemini-4-hydrogen',
  ]);
});

test('rejects malformed or blank model overrides and uses the safe default', () => {
  assert.equal(getGeminiModel({ GEMINI_MODEL: '' }), DEFAULT_GEMINI_MODEL);
  assert.equal(getGeminiModel({ GEMINI_MODEL: 'not-a-model' }), DEFAULT_GEMINI_MODEL);
  assert.equal(getGeminiModel({ GEMINI_MODEL: 'gemini; drop table' }), DEFAULT_GEMINI_MODEL);
});


export const DEFAULT_GEMINI_MODEL = 'gemini-4-hydrogen';

export const FALLBACK_GEMINI_MODELS = [
  'gemini-4-hydrogen',
  'gemini-3.5-flash-lite',
];

const MODEL_ID_PATTERN = /^gemini-[a-z0-9][a-z0-9._-]*$/i;

export function getGeminiModel(env = process.env) {
  const configured = typeof env.GEMINI_MODEL === 'string' ? env.GEMINI_MODEL.trim() : '';
  return configured && MODEL_ID_PATTERN.test(configured)
    ? configured
    : DEFAULT_GEMINI_MODEL;
}

export function getGeminiCandidateModels(env = process.env) {
  const primary = getGeminiModel(env);
  const seen = new Set();
  const candidates = [];
  for (const candidate of [primary, ...FALLBACK_GEMINI_MODELS]) {
    if (candidate && !seen.has(candidate)) {
      seen.add(candidate);
      candidates.push(candidate);
    }
  }
  return candidates;
}


import { isTestnetSupabaseUrl } from './supabase-project-policy.mjs';

const PLACEHOLDER_SUPABASE_KEY = 'YOUR_SUPABASE_SERVICE_ROLE_KEY';

export function isValidHttpsUrl(value) {
  if (typeof value !== 'string' || value.trim().length === 0) return false;
  try {
    return new URL(value.trim()).protocol === 'https:';
  } catch {
    return false;
  }
}

export function isValidSupabaseKey(value) {
  return (
    typeof value === 'string' &&
    value.trim().length > 0 &&
    value.trim() !== PLACEHOLDER_SUPABASE_KEY
  );
}

/**
 * Safely derives the public Supabase project URL from a standard Supabase JWT.
 * The derived project must still pass the fixed Testnet project policy before
 * it can be used by this repository.
 */
export function deriveSupabaseUrlFromJwt(token) {
  if (!isValidSupabaseKey(token)) return undefined;
  const parts = token.trim().split('.');
  if (parts.length !== 3) return undefined;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const json = Buffer.from(padded, 'base64').toString('utf8');
    const payload = JSON.parse(json);
    if (
      payload &&
      payload.iss === 'supabase' &&
      typeof payload.ref === 'string' &&
      /^[a-z0-9]{10,40}$/.test(payload.ref)
    ) {
      return `https://${payload.ref}.supabase.co`;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export const DEFAULT_FORESIGHT_SUPABASE_URL = 'https://mlrbbnjoczpfmbgewgrm.supabase.co';

export function resolveSupabaseUrl(env = process.env) {
  const explicitUrls = [env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_URL]
    .filter((value) => typeof value === 'string' && value.trim().length > 0);
  const derivedUrls = [
    deriveSupabaseUrlFromJwt(env.SUPABASE_SERVICE_ROLE_KEY),
    deriveSupabaseUrlFromJwt(env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
    deriveSupabaseUrlFromJwt(env.SUPABASE_PUBLISHABLE_KEY),
    deriveSupabaseUrlFromJwt(env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    deriveSupabaseUrlFromJwt(env.SUPABASE_ANON_KEY),
  ].filter((value) => typeof value === 'string');

  // Never let an explicit URL or a project ref derived from a legacy JWT route
  // this Testnet app to Mainnet, an arbitrary project, or split-brain settings.
  if (
    explicitUrls.some((value) => !isTestnetSupabaseUrl(value)) ||
    derivedUrls.some((value) => !isTestnetSupabaseUrl(value))
  ) return undefined;

  if (explicitUrls.length) return explicitUrls[0].trim().replace(/\/+$/, '');
  if (derivedUrls.length) return derivedUrls[0];

  const hasAnyKey =
    isValidSupabaseKey(env.SUPABASE_SERVICE_ROLE_KEY) ||
    isValidSupabaseKey(env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) ||
    isValidSupabaseKey(env.SUPABASE_PUBLISHABLE_KEY) ||
    isValidSupabaseKey(env.NEXT_PUBLIC_SUPABASE_ANON_KEY) ||
    isValidSupabaseKey(env.SUPABASE_ANON_KEY);
  return hasAnyKey ? DEFAULT_FORESIGHT_SUPABASE_URL : undefined;
}

export function resolveSupabaseServiceKey(env = process.env) {
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  return isValidSupabaseKey(key) ? key.trim() : undefined;
}

/**
 * Server-side read key resolver. Prefers a publishable/anon key when present
 * and falls back on the server to SUPABASE_SERVICE_ROLE_KEY for allowlisted
 * read-only queries so deployments configured only with server secrets still work.
 */
export function resolveSupabaseReadKey(env = process.env) {
  const publicCandidates = [
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    env.SUPABASE_PUBLISHABLE_KEY,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    env.SUPABASE_ANON_KEY,
  ];
  for (const candidate of publicCandidates) {
    if (isValidSupabaseKey(candidate)) {
      return candidate.trim();
    }
  }
  return resolveSupabaseServiceKey(env);
}

export const TESTNET_SUPABASE_PROJECT_REF = 'mlrbbnjoczpfmbgewgrm';
export const TESTNET_SUPABASE_URL = `https://${TESTNET_SUPABASE_PROJECT_REF}.supabase.co`;

/**
 * Accept only the dedicated Testnet/Development Supabase project URL.
 * Credentials, alternate ports, paths, queries, fragments, custom hosts and
 * the separate Mainnet project are rejected before any request is made.
 */
export function isTestnetSupabaseUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return false;
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:'
      && url.hostname.toLowerCase() === `${TESTNET_SUPABASE_PROJECT_REF}.supabase.co`
      && !url.username
      && !url.password
      && !url.port
      && url.pathname.replaceAll('/', '') === ''
      && !url.search
      && !url.hash;
  } catch {
    return false;
  }
}

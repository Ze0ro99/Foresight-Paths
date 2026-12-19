/**
 * Accept only this deployment's canonical Supabase project URL.
 * Reject cross-project routing, credentials, custom ports and URL path/query overrides.
 */
export function isExpectedSupabaseProjectUrl(value, expectedHost) {
  if (typeof value !== "string" || typeof expectedHost !== "string" || !expectedHost.trim()) return false;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:"
      && url.hostname.toLowerCase() === expectedHost.trim().toLowerCase()
      && !url.username
      && !url.password
      && !url.port
      && url.pathname === "/"
      && !url.search
      && !url.hash;
  } catch {
    return false;
  }
}

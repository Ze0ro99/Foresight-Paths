import { normalizeDomain, validateIssuerPublicKey } from './validation.mjs';

async function main() {
  const domain = normalizeDomain(process.env.HOME_DOMAIN ?? '');
  const issuer = validateIssuerPublicKey(process.env.FPO_ISSUER_PUBLIC_KEY ?? '');
  const expectedImage = `https://${domain}/brand/fpo-logo.webp`;
  const url = `https://${domain}/.well-known/pi.toml`;
  const fetchWhenReady = async (target, init, label) => {
    let lastError;
    for (let attempt = 1; attempt <= 20; attempt += 1) {
      try {
        const result = await fetch(target, {
          ...init,
          cache: 'no-store',
          redirect: 'error',
          signal: AbortSignal.timeout(15_000),
        });
        if (result.ok) return result;
        if (result.status !== 404 && result.status < 500) {
          throw new Error(`${label} returned HTTP ${result.status}; refusing to continue.`);
        }
        lastError = new Error(`${label} is not ready yet (HTTP ${result.status}).`);
      } catch (error) {
        if (error instanceof Error && /refusing to continue/.test(error.message)) throw error;
        lastError = error;
      }
      if (attempt < 20) {
        console.log(`${label} is not ready (attempt ${attempt}/20); retrying in 10 seconds.`);
        await new Promise((resolve) => setTimeout(resolve, 10_000));
      }
    }
    throw lastError ?? new Error(`${label} did not become reachable.`);
  };
  const response = await fetchWhenReady(url, {
    headers: { Accept: 'text/plain' },
  }, 'Pi token metadata');
  const body = await response.text();
  const value = (key) => {
    const match = new RegExp(`(?:^|\\n)${key}\\s*=\\s*"([^"]*)"`, 'm').exec(body);
    return match?.[1] ?? null;
  };
  if (!body.includes('[[CURRENCIES]]')) throw new Error('pi.toml is missing the [[CURRENCIES]] section.');
  if (value('code') !== 'FPO') throw new Error('pi.toml code is not FPO.');
  if (value('issuer') !== issuer) throw new Error('pi.toml issuer does not match the on-chain issuer.');
  if (value('name') !== 'Foresight Paths') throw new Error('pi.toml token name mismatch.');
  if (value('image') !== expectedImage) throw new Error('pi.toml image URL mismatch.');
  if (!response.headers.get('content-type')?.toLowerCase().includes('text/plain')) {
    throw new Error('pi.toml must be served as plain text.');
  }
  const imageResponse = await fetchWhenReady(expectedImage, {
    method: 'HEAD',
  }, 'FPO logo');
  console.log(`Pi metadata verified: ${url}`);
  console.log(`FPO logo verified: ${expectedImage}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : 'Pi metadata verification failed.');
  process.exitCode = 1;
});

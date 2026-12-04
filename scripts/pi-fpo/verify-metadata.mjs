import { normalizeDomain, validateIssuerPublicKey } from './validation.mjs';

async function main() {
  const domain = normalizeDomain(process.env.HOME_DOMAIN ?? '');
  const issuer = validateIssuerPublicKey(process.env.FPO_ISSUER_PUBLIC_KEY ?? '');
  const expectedImage = `https://${domain}/brand/fpo-logo.webp`;
  const url = `https://${domain}/.well-known/pi.toml`;
  const response = await fetch(url, {
    headers: { Accept: 'text/plain' },
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`Pi token metadata is not publicly reachable (HTTP ${response.status}).`);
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
  const imageResponse = await fetch(expectedImage, {
    method: 'HEAD',
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(15_000),
  });
  if (!imageResponse.ok) throw new Error(`FPO logo is not publicly reachable (HTTP ${imageResponse.status}).`);
  console.log(`Pi metadata verified: ${url}`);
  console.log(`FPO logo verified: ${expectedImage}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : 'Pi metadata verification failed.');
  process.exitCode = 1;
});

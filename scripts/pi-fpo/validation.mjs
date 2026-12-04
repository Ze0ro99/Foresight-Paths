export const TOKEN_CODE = 'FPO';
export const TOKEN_NAME = 'Foresight Paths';
export const MAX_STROOPS = 9_223_372_036_854_775_807n;

export function normalizeDomain(value) {
  if (typeof value !== 'string') throw new TypeError('HOME_DOMAIN must be a string.');
  const domain = value.trim().toLowerCase().replace(/\.$/, '');
  const labels = domain.split('.');
  if (
    domain.length < 3 ||
    domain.length > 253 ||
    labels.length < 2 ||
    domain.includes('://') ||
    domain.includes('/') ||
    domain.includes(':') ||
    domain.includes('@') ||
    domain.includes(' ') ||
    !labels.every((label) =>
      label.length >= 1 &&
      label.length <= 63 &&
      /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label)
    )
  ) {
    throw new Error('HOME_DOMAIN must be a hostname only (no scheme, path, port, or credentials).');
  }
  return domain;
}

export function normalizeSupply(value) {
  if (typeof value !== 'string') throw new TypeError('INITIAL_SUPPLY must be a string.');
  const raw = value.trim();
  const match = /^(0|[1-9][0-9]*)(?:\.([0-9]{1,7}))?$/.exec(raw);
  if (!match) throw new Error('INITIAL_SUPPLY must be a positive decimal with at most 7 fractional digits.');
  const whole = BigInt(match[1]);
  const fractional = BigInt((match[2] ?? '').padEnd(7, '0') || '0');
  const stroops = whole * 10_000_000n + fractional;
  if (stroops <= 0n || stroops > MAX_STROOPS) {
    throw new Error('INITIAL_SUPPLY is outside the supported Stellar asset amount range.');
  }
  return `${whole.toString()}.${fractional.toString().padStart(7, '0')}`;
}

export function validateIssuerPublicKey(value) {
  if (typeof value !== 'string' || !/^G[A-Z2-7]{55}$/.test(value)) {
    throw new Error('The FPO issuer public key is not a valid Stellar account address.');
  }
  return value;
}

export function buildPiToml({ issuer, homeDomain }) {
  const checkedIssuer = validateIssuerPublicKey(issuer);
  const domain = normalizeDomain(homeDomain);
  return [
    '[[CURRENCIES]]',
    'code = "FPO"',
    `issuer = "${checkedIssuer}"`,
    'name = "Foresight Paths"',
    'desc = "FPO is an experimental asset for Foresight Paths development and integration testing on Pi Testnet only. It has no Mainnet value or redemption promise."',
    `image = "https://${domain}/brand/fpo-logo.webp"`,
    '',
  ].join('\n');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    const homeDomain = normalizeDomain(process.env.HOME_DOMAIN ?? '');
    const initialSupply = normalizeSupply(process.env.INITIAL_SUPPLY ?? '');
    console.log(`Validated Pi Testnet configuration: FPO, supply=${initialSupply}, home_domain=${homeDomain}`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'Invalid FPO configuration.');
    process.exitCode = 1;
  }
}

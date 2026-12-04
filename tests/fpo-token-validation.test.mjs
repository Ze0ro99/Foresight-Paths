import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPiToml,
  normalizeDomain,
  normalizeSupply,
  upsertPiToml,
  validateIssuerPublicKey,
  TOKEN_CODE,
} from '../scripts/pi-fpo/validation.mjs';

const ISSUER = 'G' + 'A'.repeat(55);

test('FPO asset code remains exactly FPO', () => {
  assert.equal(TOKEN_CODE, 'FPO');
});

test('normalizes supported FPO supplies to seven Stellar decimal places', () => {
  assert.equal(normalizeSupply('1'), '1.0000000');
  assert.equal(normalizeSupply('314.159'), '314.1590000');
  assert.equal(normalizeSupply('0.0000001'), '0.0000001');
});

test('rejects zero, negative, exponent, excess precision, and overflow supplies', () => {
  for (const value of ['0', '-1', '1e3', '1.00000001', '01', '1,000']) {
    assert.throws(() => normalizeSupply(value));
  }
  assert.throws(() => normalizeSupply('922337203685.4775808'));
});

test('accepts a hostname and rejects URL/path/credential input', () => {
  assert.equal(normalizeDomain('Foresight.Example.com.'), 'foresight.example.com');
  for (const value of ['https://example.com', 'example.com/path', 'example.com:443', 'user@example.com', 'localhost']) {
    assert.throws(() => normalizeDomain(value));
  }
});

test('validates a Stellar issuer public key', () => {
  assert.equal(validateIssuerPublicKey(ISSUER), ISSUER);
  assert.throws(() => validateIssuerPublicKey('S' + 'A'.repeat(55)));
});

test('generates Pi metadata with the configured issuer and HTTPS logo URL', () => {
  const toml = buildPiToml({ issuer: ISSUER, homeDomain: 'Foresight.Example.com' });
  assert.match(toml, /\[\[CURRENCIES\]\]/);
  assert.match(toml, /code = "FPO"/);
  assert.match(toml, new RegExp(`issuer = "${ISSUER}"`));
  assert.match(toml, /image = "https:\/\/foresight\.example\.com\/brand\/fpo-logo\.webp"/);
  assert.doesNotMatch(toml, /PRIVATE|SECRET|YOUR_/);
});


test('appends FPO metadata without deleting other Pi currency entries', () => {
  const existing = [
    '[[CURRENCIES]]',
    'code = "XYZ"',
    'issuer = "' + ISSUER + '"',
    'name = "Existing Asset"',
    '',
  ].join('\n');
  const result = upsertPiToml(existing, {
    issuer: ISSUER,
    homeDomain: 'Foresight.Example.com',
  });
  assert.match(result, /code = "XYZ"/);
  assert.match(result, /code = "FPO"/);
  assert.equal((result.match(/code = "FPO"/g) ?? []).length, 1);
});

test('updates only the matching FPO section when the issuer is unchanged', () => {
  const existing = buildPiToml({ issuer: ISSUER, homeDomain: 'old.example.com' }) +
    '\n' +
    '[[CURRENCIES]]\ncode = "XYZ"\nissuer = "' + ISSUER + '"\nname = "Existing Asset"\n';
  const result = upsertPiToml(existing, {
    issuer: ISSUER,
    homeDomain: 'new.example.com',
  });
  assert.match(result, /image = "https:\/\/new\.example\.com\/brand\/fpo-logo\.webp"/);
  assert.match(result, /code = "XYZ"/);
  assert.equal((result.match(/code = "FPO"/g) ?? []).length, 1);
});

test('refuses to replace an existing FPO section with another issuer', () => {
  const otherIssuer = 'G' + 'B'.repeat(55);
  const existing = buildPiToml({ issuer: otherIssuer, homeDomain: 'old.example.com' });
  assert.throws(() => upsertPiToml(existing, {
    issuer: ISSUER,
    homeDomain: 'new.example.com',
  }), /different or unverified issuer/);
});

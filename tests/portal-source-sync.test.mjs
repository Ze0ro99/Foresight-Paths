import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateRegistry, isSensitivePath } from '../scripts/sync-portal-sources.mjs';

const registry = JSON.parse(readFileSync(new URL('../config/portal-repositories.json', import.meta.url), 'utf8'));

test('the Testnet registry contains exactly nine unique specialist repositories', () => {
  assert.equal(validateRegistry(registry), true);
  assert.equal(registry.portals.length, 9);
  assert.equal(new Set(registry.portals.map((portal) => portal.repository)).size, 9);
  assert.equal(new Set(registry.portals.map((portal) => portal.id)).size, 9);
});

test('Testnet reads Testnet source branches and keeps the wallet on its dedicated Testnet deployment', () => {
  assert.equal(registry.synchronization.sourceBranch, 'per-portal-explicit');
  const wallet = registry.portals.find((portal) => portal.id === 'pfo-wallet');
  assert.equal(wallet.branch, 'main');
  assert.equal(wallet.sourceMode, 'shared-code-with-dedicated-testnet-environment');
  assert.equal(wallet.deploymentUrl, 'https://pfo-wallet-testnet-portal.vercel.app');
  for (const portal of registry.portals.filter((item) => item.id !== 'pfo-wallet')) {
    assert.equal(portal.branch, 'testnet', portal.id);
  }
});

test('Testnet has its own project and gated payment authority', () => {
  assert.equal(registry.destination.network, 'testnet');
  assert.equal(registry.destination.supabaseProject, 'mlrbbnjoczpfmbgewgrm');
  assert.equal(registry.destination.productionWritesAllowed, false);
  assert.equal(registry.destination.paymentAuthority, 'testnet-gated');
  assert.equal(registry.synchronization.autoMerge, false);
  assert.equal(registry.synchronization.productionDeploy, false);
  assert.equal(registry.synchronization.executeImportedSource, false);
});

test('Testnet registry distinguishes the wallet deployment from eight specialist previews', () => {
  const wallet = registry.portals.find((portal) => portal.id === 'pfo-wallet');
  assert.equal(wallet.deploymentStatus, 'testnet-deployment-ready');
  assert.match(wallet.deploymentUrl, /pfo-wallet-testnet-portal/);
  const previews = registry.portals.filter((portal) => portal.id !== 'pfo-wallet');
  assert.equal(previews.length, 8);
  for (const portal of previews) {
    assert.equal(portal.deploymentStatus, 'testnet-preview-ready', portal.id);
    assert.match(portal.deploymentUrl, /^https:\/\//, portal.id);
  }
});

test('private environment files and key material are rejected', () => {
  for (const file of ['.env', '.env.production', 'server/id_rsa', 'tls/cert.pem', 'keys/app.key', 'backup/db.sqlite']) {
    assert.equal(isSensitivePath(file), true, file);
  }
  assert.equal(isSensitivePath('.env.example'), false);
  assert.equal(isSensitivePath('README.md'), false);
});

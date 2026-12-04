import { appendFileSync } from 'node:fs';
import * as StellarSdk from '@stellar/stellar-sdk';
import { normalizeDomain, normalizeSupply, TOKEN_CODE, TOKEN_NAME } from './validation.mjs';

const HORIZON_URL = 'https://api.testnet.minepi.com';
const NETWORK_PASSPHRASE = 'Pi Testnet';

function output(name, value) {
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${name}=${value}\n`);
}

function amountToStroops(value) {
  const [whole, fractional] = value.split('.');
  return BigInt(whole) * 10_000_000n + BigInt(fractional);
}

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    cache: 'no-store',
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`Pi Testnet Horizon returned HTTP ${response.status}.`);
  return response.json();
}

async function submit(server, sourceKeypair, operation) {
  const account = await server.loadAccount(sourceKeypair.publicKey());
  const fee = String(await server.fetchBaseFee());
  const transaction = new StellarSdk.TransactionBuilder(account, {
    fee,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(operation)
    .setTimeout(180)
    .build();
  transaction.sign(sourceKeypair);
  const result = await server.submitTransaction(transaction);
  if (!result?.hash) throw new Error('Horizon did not return a transaction hash.');
  console.log(`Submitted Testnet transaction: ${result.hash}`);
  return result.hash;
}

async function main() {
  const issuerSecret = process.env.ISSUER_SECRET ?? '';
  const distributorSecret = process.env.DISTRIBUTOR_SECRET ?? '';
  if (!issuerSecret || !distributorSecret) throw new Error('ISSUER_SECRET and DISTRIBUTOR_SECRET are both required.');
  const homeDomain = normalizeDomain(process.env.HOME_DOMAIN ?? '');
  const supply = normalizeSupply(process.env.INITIAL_SUPPLY ?? '');
  const issuer = StellarSdk.Keypair.fromSecret(issuerSecret);
  const distributor = StellarSdk.Keypair.fromSecret(distributorSecret);

  if (issuer.publicKey() === distributor.publicKey()) {
    throw new Error('Issuer and distributor must be two different Pi Testnet wallets.');
  }

  const network = await fetchJson(`${HORIZON_URL}/`);
  if (network.network_passphrase !== NETWORK_PASSPHRASE) {
    throw new Error('Horizon network passphrase mismatch. Refusing to sign.');
  }

  const server = new StellarSdk.Horizon.Server(HORIZON_URL);
  const issuerAccount = await server.loadAccount(issuer.publicKey());
  const distributorAccount = await server.loadAccount(distributor.publicKey());
  const assetResponse = await fetch(`${HORIZON_URL}/assets?asset_code=${TOKEN_CODE}&asset_issuer=${encodeURIComponent(issuer.publicKey())}`, {
    headers: { Accept: 'application/json' },
    cache: 'no-store',
    signal: AbortSignal.timeout(15_000),
  });
  if (!assetResponse.ok) throw new Error(`Could not check FPO asset state (HTTP ${assetResponse.status}).`);
  const assetPayload = await assetResponse.json();
  const records = assetPayload?._embedded?.records ?? [];
  const asset = new StellarSdk.Asset(TOKEN_CODE, issuer.publicKey());
  const expectedStroops = amountToStroops(supply);
  const existingHomeDomain = (issuerAccount.home_domain ?? '').toLowerCase();

  if (existingHomeDomain && existingHomeDomain !== homeDomain) {
    throw new Error('The issuer wallet already has a different home domain. Refusing to overwrite it.');
  }

  let trustlineTx = 'already-established';
  let issuanceTx = 'already-issued';
  let homeDomainTx = 'already-configured';

  // Configure token discovery before any issuance transaction. If this fails,
  // the workflow stops without minting an asset that has no discoverable domain.
  if (existingHomeDomain !== homeDomain) {
    homeDomainTx = await submit(server, issuer, StellarSdk.Operation.setOptions({ homeDomain }));
  }

  if (records.length > 0) {
    const matchingAsset = records.find((record) => record.asset_code === TOKEN_CODE && record.asset_issuer === issuer.publicKey());
    if (!matchingAsset) throw new Error('Horizon returned an inconsistent FPO asset record.');

    const actualSupply = amountToStroops(normalizeSupply(String(matchingAsset.amount)));
    const received = distributorAccount.balances.find((balance) =>
      balance.asset_type !== 'native' &&
      balance.asset_code === TOKEN_CODE &&
      balance.asset_issuer === issuer.publicKey()
    );
    const distributorBalance = received
      ? amountToStroops(normalizeSupply(String(received.balance)))
      : 0n;

    // A trustline may be visible on-chain before the first issuance. Resume that
    // exact interrupted state rather than treating it as a completed token.
    if (actualSupply === 0n && distributorBalance === 0n) {
      if (!received) {
        trustlineTx = await submit(server, distributor, StellarSdk.Operation.changeTrust({ asset }));
      }
      issuanceTx = await submit(server, issuer, StellarSdk.Operation.payment({
        destination: distributor.publicKey(),
        asset,
        amount: supply,
      }));
    } else if (actualSupply === expectedStroops && distributorBalance >= expectedStroops) {
      console.log('Verified the existing FPO asset and distributor balance; duplicate issuance was skipped.');
    } else {
      throw new Error('An FPO asset already exists with a different supply or distributor balance. Manual reconciliation is required; no additional mint was attempted.');
    }
  } else {
    if (issuerAccount.balances.length === 0 || distributorAccount.balances.length === 0) {
      throw new Error('Both issuer and distributor wallets must be activated on Pi Testnet.');
    }

    // A prior interrupted run may already have created this zero-balance trustline.
    // Detect it from the distributor account so retries do not submit a duplicate changeTrust.
    const existingTrustline = distributorAccount.balances.find((balance) =>
      balance.asset_type !== 'native' &&
      balance.asset_code === TOKEN_CODE &&
      balance.asset_issuer === issuer.publicKey()
    );
    if (!existingTrustline) {
      trustlineTx = await submit(server, distributor, StellarSdk.Operation.changeTrust({ asset }));
    }
    issuanceTx = await submit(server, issuer, StellarSdk.Operation.payment({
      destination: distributor.publicKey(),
      asset,
      amount: supply,
    }));
  }

  // Verify final chain state even when this run resumed a previously-created
  // trustline or observed an already-issued asset.
  const [updatedIssuer, updatedDistributor, updatedAssets] = await Promise.all([
    server.loadAccount(issuer.publicKey()),
    server.loadAccount(distributor.publicKey()),
    fetchJson(`${HORIZON_URL}/assets?asset_code=${TOKEN_CODE}&asset_issuer=${encodeURIComponent(issuer.publicKey())}`),
  ]);
  const issuedAsset = updatedAssets?._embedded?.records?.find((record) =>
    record.asset_code === TOKEN_CODE && record.asset_issuer === issuer.publicKey()
  );
  const receivedAfter = updatedDistributor.balances.find((balance) =>
    balance.asset_type !== 'native' &&
    balance.asset_code === TOKEN_CODE &&
    balance.asset_issuer === issuer.publicKey()
  );
  if (!issuedAsset || amountToStroops(normalizeSupply(String(issuedAsset.amount))) !== expectedStroops) {
    throw new Error('Post-issuance verification failed: total FPO supply does not match the requested initial supply.');
  }
  if (!receivedAfter || amountToStroops(normalizeSupply(String(receivedAfter.balance))) < expectedStroops) {
    throw new Error('Post-issuance verification failed: distributor did not receive the complete FPO supply.');
  }
  if ((updatedIssuer.home_domain ?? '').toLowerCase() !== homeDomain) {
    throw new Error('Post-issuance verification failed: issuer home domain was not saved.');
  }

  const issuerPublicKey = issuer.publicKey();
  const distributorPublicKey = distributor.publicKey();
  output('FPO_ISSUER_PUBLIC_KEY', issuerPublicKey);
  output('FPO_DISTRIBUTOR_PUBLIC_KEY', distributorPublicKey);
  output('FPO_INITIAL_SUPPLY', supply);
  output('FPO_HOME_DOMAIN', homeDomain);
  output('FPO_TRUSTLINE_TX', trustlineTx);
  output('FPO_ISSUANCE_TX', issuanceTx);
  output('FPO_HOME_DOMAIN_TX', homeDomainTx);

  console.log(`Verified ${TOKEN_NAME} (${TOKEN_CODE}) on Pi Testnet.`);
  console.log(`Issuer: ${issuerPublicKey}`);
  console.log(`Distributor: ${distributorPublicKey}`);
  console.log(`Initial supply: ${supply} FPO`);
  console.log(`Home domain: ${homeDomain}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : 'FPO Testnet issuance failed.');
  process.exitCode = 1;
});

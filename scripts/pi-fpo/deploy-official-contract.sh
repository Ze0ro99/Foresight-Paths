#!/usr/bin/env bash
set -euo pipefail

: "${ISSUER_SECRET:?ISSUER_SECRET is required}"
: "${DISTRIBUTOR_SECRET:?DISTRIBUTOR_SECRET is required}"
: "${FPO_ISSUER_PUBLIC_KEY:?FPO_ISSUER_PUBLIC_KEY is required}"
: "${FPO_SUBSCRIPTION_WASM:?FPO_SUBSCRIPTION_WASM is required}"

RPC_URL="https://rpc.testnet.minepi.com"
NETWORK_PASSPHRASE="Pi Testnet"
ASSET="FPO:${FPO_ISSUER_PUBLIC_KEY}"
SALT="$(printf '%s' 'Ze0ro99/Foresight-Paths/FPO/subscription/v1' | sha256sum | cut -d' ' -f1)"

ISSUER_PUBLIC_KEY="$(node --input-type=module -e "import * as S from '@stellar/stellar-sdk'; console.log(S.Keypair.fromSecret(process.env.ISSUER_SECRET).publicKey())")"
DISTRIBUTOR_PUBLIC_KEY="$(node --input-type=module -e "import * as S from '@stellar/stellar-sdk'; console.log(S.Keypair.fromSecret(process.env.DISTRIBUTOR_SECRET).publicKey())")"
[[ "${ISSUER_PUBLIC_KEY}" == "${FPO_ISSUER_PUBLIC_KEY}" ]] || { echo "::error::ISSUER_SECRET does not match FPO issuer."; exit 1; }
[[ "${ISSUER_PUBLIC_KEY}" != "${DISTRIBUTOR_PUBLIC_KEY}" ]] || { echo "::error::Issuer and distributor must be different wallets."; exit 1; }

SAC_ID="$(stellar contract id asset --asset "${ASSET}" --rpc-url "${RPC_URL}" --network-passphrase "${NETWORK_PASSPHRASe}" | grep -Eo 'C[A-Z2-7]{55}' | tail -n1)"
[[ -n "${SAC_ID}" ]] || { echo "::error::Unable to derive FPO SAC address."; exit 1; }

if ! stellar contract invoke --id "${SAC_ID}" --source-account "${DISTRIBUTOR_SECRET}" --rpc-url "${RPC_URL}" --network-passphrase "${NETWORK_PASSPHRASE}" -- name >/dev/null 2>&1; then
  stellar contract asset deploy --asset "${ASSET}" --source-account "${DISTRIBUTOR_SECRET}" --rpc-url "${RPC_URL}" --network-passphrase "${NETWORK_PASSPHRASE}"
fi

# Install the pinned WASM first, then derive the deterministic instance address.
WASM_HASH="$(stellar contract upload --wasm "${FPO_SUBSCRIPTION_WASM}" --source-account "${DISTRIBUTOR_SECRET}" --rpc-url "${RPC_URL}" --network-passphrase "${NETWORK_PASSPHRASE}" | grep -Eo '[a-f0-9]{64}' | tail -n1)"
[[ -n "${WASM_HASH}" ]] || { echo "::error::Unable to upload/read subscription WASM hash."; exit 1; }
CONTRACT_ID="$(stellar contract id wasm --wasm-hash "${WASM_HASH}" --salt "${SALT}" --source-account "${DISTRIBUTOR_SECRET}" --rpc-url "${RPC_URL}" --network-passphrase "${NETWORK_PASSPHRASE}" | grep -Eo 'C[A-Z2-7]{55}' | tail -n1)"
[[ -n "${CONTRACT_ID}" ]] || { echo "::error::Unable to derive subscription contract address."; exit 1; }

if ! stellar contract invoke --id "${CONTRACT_ID}" --source-account "${DISTRIBUTOR_SECRET}" --rpc-url "${RPC_URL}" --network-passphrase "${NETWORK_PASSPHRASE}" -- version >/dev/null 2>&1; then
  stellar contract deploy --wasm-hash "${WASM_HASH}" --salt "${SALT}" --source-account "${DISTRIBUTOR_SECRET}" --rpc-url "${RPC_URL}" --network-passphrase "${NETWORK_PASSPHRASE}" -- --admin "${ISSUER_PUBLIC_KEY}" --token "${SAC_ID}"
fi

# This read-only call verifies both new and previously deployed instances.
stellar contract invoke --id "${CONTRACT_ID}" --source-account "${DISTRIBUTOR_SECRET}" --rpc-url "${RPC_URL}" --network-passphrase "${NETWORK_PASSPHRASE}" -- version

{
  echo "FPO_SAC_CONTRACT_ID=${SAC_ID}"
  echo "FPO_SUBSCRIPTION_CONTRACT_ID=${CONTRACT_ID}"
  echo "FPO_DISTRIBUTOR_PUBLIC_KEY=${DISTRIBUTOR_PUBLIC_KEY}"
} >> "${GITHUB_ENV}"

echo "FPO SAC: ${SAC_ID}"
echo "FPO subscription contract: ${CONTRACT_ID}"

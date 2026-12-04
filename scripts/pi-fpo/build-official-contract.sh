#!/usr/bin/env bash
set -euo pipefail

readonly UPSTREAM_REPO="https://github.com/PiNetwork/SmartContracts.git"
readonly UPSTREAM_COMMIT="74c48c6df57f21bd413ec84082dbb9b81ba4d3f1"
readonly WORKDIR=".tmp/pi-smartcontracts"
readonly MANIFEST="${WORKDIR}/contracts/subscription/Cargo.toml"

rm -rf "${WORKDIR}"
mkdir -p .tmp
git clone --quiet --filter=blob:none "${UPSTREAM_REPO}" "${WORKDIR}"
git -C "${WORKDIR}" checkout --quiet "${UPSTREAM_COMMIT}"
ACTUAL_COMMIT="$(git -C "${WORKDIR}" rev-parse HEAD)"
if [[ "${ACTUAL_COMMIT}" != "${UPSTREAM_COMMIT}" ]]; then
  echo "::error::The checked-out Pi SmartContracts revision does not match the pinned revision."
  exit 1
fi

# The pinned upstream lockfile currently selects ethnum 1.5.2, which fails to compile
# with newer Rust standard libraries (E0512). Update only this compatible transitive
# dependency to the fixed 1.5.3 release; keep the Pi source commit and all other locks pinned.
cargo update --manifest-path "${MANIFEST}" -p ethnum --precise 1.5.3
grep -A2 -m1 '^name = "ethnum"

WASM="${WORKDIR}/target/wasm32v1-none/release/subscription.wasm"
if [[ ! -f "${WASM}" ]]; then
  WASM="${WORKDIR}/target/wasm32-unknown-unknown/release/subscription.wasm"
fi
if [[ ! -s "${WASM}" ]]; then
  echo "::error::The official subscription contract WASM was not produced."
  exit 1
fi

WASM_SHA256="$(sha256sum "${WASM}" | awk '{print $1}')"
echo "FPO_SUBSCRIPTION_WASM=${WASM}" >> "${GITHUB_ENV}"
echo "FPO_SUBSCRIPTION_WASM_SHA256=${WASM_SHA256}" >> "${GITHUB_ENV}"
echo "Built the official Pi subscription contract at ${ACTUAL_COMMIT}."
echo "WASM SHA-256: ${WASM_SHA256}"
 "${WORKDIR}/Cargo.lock" | grep -q 'version = "1.5.3"'

cargo test --locked --manifest-path "${MANIFEST}"
stellar contract build --manifest-path "${MANIFEST}" --optimize

WASM="${WORKDIR}/target/wasm32v1-none/release/subscription.wasm"
if [[ ! -f "${WASM}" ]]; then
  WASM="${WORKDIR}/target/wasm32-unknown-unknown/release/subscription.wasm"
fi
if [[ ! -s "${WASM}" ]]; then
  echo "::error::The official subscription contract WASM was not produced."
  exit 1
fi

WASM_SHA256="$(sha256sum "${WASM}" | awk '{print $1}')"
echo "FPO_SUBSCRIPTION_WASM=${WASM}" >> "${GITHUB_ENV}"
echo "FPO_SUBSCRIPTION_WASM_SHA256=${WASM_SHA256}" >> "${GITHUB_ENV}"
echo "Built the official Pi subscription contract at ${ACTUAL_COMMIT}."
echo "WASM SHA-256: ${WASM_SHA256}"

# Pi Testnet x402 — capability discovery boundary

**Status:** Read-only discovery only. No x402 payment challenge, authorization verification, settlement, paid tool execution or entitlement delivery is implemented.

## Why the adapter is not enabled

Pi's [Ecosystem Summit announcement](https://minepi.com/blog/ecosystem-summit-begins/) demonstrates x402-compatible Pi payments on Pi Testnet and states that Pi submitted its specification to the x402 Foundation for review. The final Pi scheme and authoritative network identifier must be taken from the reviewed specification, not inferred.

The public [x402 development facilitator capability endpoint](https://x402.org/facilitator/supported) was checked on 19 December 2026. Its current `/supported` response advertises networks including `stellar:testnet`, `eip155:84532`, Solana devnet, Algorand, Aptos, Hedera and XRP. It does not advertise a Pi-specific network/scheme entry. A `stellar:testnet` capability is not a Pi Testnet capability.

The inspected public [RoboPay repository](https://github.com/fabricfoundation/RoboPay) configures an EVM payee address, an EVM staking address and an EVM/CAIP-2 payment network such as `eip155:84532`. It is not an authoritative Pi Testnet facilitator and must not be adapted by relabelling an EVM or Stellar network as Pi.

## Read-only endpoint

`GET /api/x402/pi-testnet` is restricted to a runtime explicitly configured as Pi Testnet (`PI_NETWORK=Pi Testnet`, `PI_DIRECT_TESTNET_ENABLED=true`, and matching server/browser sandbox values). It reads the public x402 `/supported` list from one fixed HTTPS origin and returns only bounded `version + scheme + network` entries.

The endpoint never reads a Pi API key, payment id, access token, wallet, receipt or Supabase credential. It does not call `/verify` or `/settle`, does not create a 402 challenge, and does not execute MCP tools.

## Required official configuration

No Pi x402 variables were present in the Testnet Vercel environment at the time of this check. The endpoint therefore leaves the following fields unconfigured rather than guessing:

- `PI_X402_TESTNET_NETWORK_ID` — the exact official Pi Testnet CAIP-2 identifier.
- `PI_X402_TESTNET_SCHEME` — the final Pi scheme name from the reviewed specification.
- `PI_X402_TESTNET_VERSION` — the x402 protocol version supported by that Pi scheme.

Only an exact match of all three values against a facilitator's `/supported` response can report that the facilitator advertises the configured scheme. Even then, payment execution remains disabled until the facilitator's verify/settle semantics, asset, issuer, authorization envelope, nonce/expiry/replay rules, transaction read-back, and failure recovery are verified and exercised in Pi Browser.

## Safety boundary

- Pi Testnet only. This endpoint returns 404 if deployed with a different or inconsistent network configuration.
- No fallback to Stellar, Base, BSC, Solana or an EVM CAIP-2 identifier.
- No payment execution, settlement, subscription/entitlement change, wallet operation or ledger write.
- Existing Testnet Pi SDK checkout remains a separate native Pi Platform path and is not silently replaced by x402.
- Mainnet x402 remains disabled until Pi publishes Mainnet-specific launch/scheme details and a compatible facilitator advertises them.

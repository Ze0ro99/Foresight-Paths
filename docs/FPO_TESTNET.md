# FPO Token and Pi Testnet Smart Contracts

This implementation is Testnet-only. FPO is a separate experimental blockchain asset for development and testing; it is not Pi, has no Mainnet value, and carries no redemption, price, or investment promise.

**Strict separation from the existing application:** FPO is not the application's existing Pi Mainnet points, user balances, loyalty/reward points, internal credits, or any existing app token/currency. The app's Mainnet points retain their current meaning and separate business logic; this FPO asset is only an isolated Pi Testnet token experiment. Do not rename, convert, bridge, map, debit, credit, award, or otherwise connect FPO to those points or Mainnet records. This workflow makes no changes to Mainnet user balances, points, rewards, payment logic, production database, or Production deployment.

## Architecture

FPO is issued as a classic Stellar asset on Pi Testnet, following the official Pi token-creation instructions. Its Soroban interface is the deterministic Stellar Asset Contract (SAC) for that classic asset. The subscription contract is the unmodified official Pi subscription contract from `PiNetwork/SmartContracts`, pinned to commit `74c48c6df57f21bd413ec84082dbb9b81ba4d3f1`.

- Asset code: `FPO`
- Network passphrase: `Pi Testnet`
- Horizon: `https://api.testnet.minepi.com`
- Soroban RPC: `https://rpc.testnet.minepi.com`
- Token logo: `public/brand/fpo-logo.webp`
- Pi metadata path: `/.well-known/pi.toml`

The SAC is the Soroban token interface for the FPO classic asset. The official subscription contract uses Soroban token allowance and `transfer_from` flows; it does not replace the Pi DEX asset or implement a separate ERC-20 token.

## Required GitHub Actions secrets

Configure these in **Settings → Secrets and variables → Actions** before running the workflow. `VERCEL_TOKEN` is optional. The test workflow uses it only for Vercel Preview deployments, never Production:

| Secret | Purpose |
| --- | --- |
| `DISTRIBUTOR_SECRET` | Separate Pi Testnet distributor wallet. Receives the initial FPO supply and pays deployment fees. |
| `ISSUER_SECRET` | A different, dedicated Pi Testnet issuer wallet. This is required by Pi's two-wallet issuance process. |
| `VERCEL_TOKEN` | Optional. Enables a direct Vercel CLI Preview deployment for the test branch. It is never used with `--prod` and does not trigger Production deployment. |

Never print, commit, upload, or expose wallet seeds or API tokens. The workflow fails during preflight if any required secret is absent; no blockchain transaction is attempted.

Both wallets must be created and activated on Pi Testnet in Pi Wallet. They must be different accounts and must hold enough Test-Pi for the trustline, reserve, and transaction fees.

## Manual workflow inputs

The workflow file must first be present on the repository's default branch for GitHub Actions to expose its manual dispatch UI. Then choose **FPO Pi Testnet Asset & Soroban Deployment** and set the run ref to `feat/fpo-testnet-asset-soroban`; its job-level guard rejects `main` and every other ref. It requires the exact scope confirmation `PI_TESTNET_FPO_ONLY` before any wallet secret is used.

- `confirm_testnet_scope`: exact confirmation string `PI_TESTNET_FPO_ONLY`; this authorizes only the separate FPO Pi Testnet experiment, not Mainnet points or Production.
- `home_domain`: the public HTTPS Preview hostname that serves this Foresight feature-branch deployment (hostname only, without `https://`, path, or port). The workflow uses it as the issuer home domain.
- `initial_supply`: the exact FPO supply to issue, as a positive decimal with at most seven fractional digits. Stellar asset amounts use seven decimal places.
- `distributor_public_key`: expected public address for the distributor secret. For this deployment, compare against the owner-supplied address `GAAGYGG4PUSBI3IUWQWNMQLMCXQHSNYCN5H6AQ2SK4XIHL6Q6KUXNBSD`. The workflow derives the address from `DISTRIBUTOR_SECRET` and aborts if they do not match.

The requested example initial supply is `10000000` (10 million FPO). This is a Testnet issuance input only; it does not establish price, value, or DEX liquidity. It is not the app's Mainnet points supply and must not be copied into app points/reward settings.
The workflow does not invent a supply, domain, liquidity ratio, or initial pool contribution. It does not require a Vercel CLI token when the repository is already connected to the Vercel project; public metadata verification is the release gate in either deployment mode.

## Automated sequence

1. Validate secrets, the domain, the supply, and the Pi Testnet network before signing.
2. Run the Foresight application lint, unit, type, Deno, and production-build checks.
3. Clone the official Pi SmartContracts repository at the pinned commit, update only its affected transitive `ethnum` lock entry from 1.5.2 to the fixed 1.5.3 patch release (the upstream contract source commit remains pinned), run its subscription contract tests, and build its optimized WASM. This avoids the Rust `E0512` compile failure in `ethnum 1.5.2` on newer toolchains.
4. Derive only public issuer/distributor addresses and upsert the FPO section in `public/.well-known/pi.toml` on the feature branch, preserving other currency sections and refusing to replace an existing FPO issuer.
5. Deploy the metadata-enabled Foresight build to Vercel Preview through the feature-branch Git integration or optional pinned Vercel CLI path, then wait until `pi.toml` is publicly served as `text/plain` and the logo is reachable over HTTPS.
6. Set the issuer home domain, establish the distributor trustline, and issue the exact requested FPO supply. The script verifies the Horizon total supply and distributor balance; it resumes an interrupted zero-supply trustline state safely and refuses duplicate or inconsistent issuance.
7. Deploy the FPO SAC and the official Pi subscription Soroban contract to Pi Testnet. The subscription contract is initialized with the issuer wallet as admin and the FPO SAC address as its token.
8. Invoke the subscription contract's `version` method and persist public deployment identifiers and transaction references in `docs/FPO_TESTNET_DEPLOYMENT.json`.
9. Keep issuer signing authority in secure custody; the workflow does not irreversibly disable issuer signing.

The action does not publish private keys or secret values in logs, outputs, artifacts, or repository files.

## Pi Wallet discovery and Pi DEX liquidity

The token-creation workflow publishes the issuer's `home_domain` and the required public `pi.toml` metadata before issuing FPO. The Preview deployment's Next.js response explicitly serves `/.well-known/pi.toml` as `text/plain` with short CDN caching. Pi's server must discover and accept the metadata before the token appears in Pi Wallet; a successful Horizon issuance is not proof of immediate listing.

Pi's documented Testnet liquidity-pool flow is performed in Pi Wallet: **Tokens → Liquidity Pools → My Pools**, then select Test-Pi and FPO. Pool creation requires the owner to choose and confirm the amount of Test-Pi and FPO to contribute. No pool is created automatically by this repository workflow because no liquidity amounts or initial pool ratio were provided. The DEX pool is not considered live until the Wallet UI confirms it. This repository workflow does not sign a liquidity-pool transaction or choose liquidity amounts on the owner's behalf.

Test-Pi is for testing only and has no monetary value. Pi Testnet may be reset; contracts, balances, and asset state must be re-verified after a reset.

## Operational recovery

The issuance script is deliberately fail-closed. If Horizon already reports FPO but the total supply, distributor balance, or home domain differs from the requested values, it stops and asks for manual reconciliation rather than minting again. Keep `ISSUER_SECRET` in a dedicated secret store with strict access control. Do not disable issuer authority as part of this initial Testnet workflow.

The deterministic subscription deployment salt is stable for this pinned integration. Do not change the upstream source commit or salt for a retry without reviewing the existing on-chain contract instance first.

## Upstream references

- [Pi Developer Documentation — Tokens](https://developers.minepi.com/docs/use-native-features/Tokens)
- [Pi Developer Documentation](https://developers.minepi.com/docs)
- [PiRC2 subscription RFC](https://github.com/PiNetwork/PiRC/tree/main/PiRC2)
- [Official Pi SmartContracts repository](https://github.com/PiNetwork/SmartContracts)
- [Stellar Asset Contract and Soroban documentation](https://developers.stellar.org/docs/build/smart-contracts)
- [Pi DEX and AMM Testnet announcement](https://minepi.com/blog/dex-amm-token-creation/)

The upstream SmartContracts repository includes the PiOS License. Review that license and the application's separate PiOS submission/licensing status before enabling this integration beyond Testnet experimentation.

The CI lockfile adjustment is intentionally limited to `ethnum 1.5.3`, a compatible patch-level update fixing the `TryFromIntError` layout compilation regression in `ethnum 1.5.2`; the Pi subscription source and all other upstream contract code remain pinned to the documented commit. See the [ethnum 1.5.3 crate](https://docs.rs/ethnum/1.5.3/ethnum/) and the [Rust issue documenting the `E0512` regression](https://github.com/rust-lang/rust/issues/157363).


## Mainnet points and Production isolation guarantee

The existing app points/currency on Pi Mainnet are a separate product feature and remain untouched. FPO's Testnet issuer, distributor, trustline, supply, SAC, and subscription contract are isolated test artifacts; no Mainnet asset, wallet balance, Pi app points, rewards, user records, or Production environment is modified by this workflow. There is no points-to-FPO conversion or parity assumption.



This workflow is restricted to `feat/fpo-testnet-asset-soroban`. It checks out, commits, pulls, and pushes only that branch. It does not write to `main`, does not call Vercel with `--prod`, and uses `vercel pull --environment=preview`, `vercel build`, and `vercel deploy --prebuilt` only. The optional `VERCEL_TOKEN` is a Preview deployment credential in this workflow, not a production-release trigger. Exporting this tested service into a separate production repository and configuring its production Vercel deployment must be a distinct, deliberate release process.

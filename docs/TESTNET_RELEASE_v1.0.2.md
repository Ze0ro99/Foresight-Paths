# Foresight Paths — Testnet v1.0.2 candidate

**Release channel:** Pi Testnet only  
**Application version:** 1.0.2  
**Pi JavaScript SDK API:** 2.0  
**Pi Core Protocol target:** 28  
**Testnet application:** https://foresight-paths-observatory.vercel.app  
**PiNet entry:** https://fpo1660.pinet.com  
**Repository:** https://github.com/Ze0ro99/Foresight-Paths

## Purpose

v1.0.2 corrects the Testnet agent-workbench eligibility gate, synchronizes its deployed Supabase Edge Function source into the repository, and enables a restricted read-only simulation workspace on the isolated Pi Testnet Supabase project.

The v1.0.2 candidate has been merged to the Testnet repository main branch and deployed to the dedicated Testnet Vercel project. The stable GitHub release tag is still gated on the five acceptance checks below.

## Testnet features included

- Four reviewed credential-free agents are enabled on Testnet only: Cyber Threat Watch, Global Disaster Watch, News Source Verifier, and Pi Testnet Observer.
- Agents can be created and run in read-only simulation mode after the user signs in with Pi Browser; results are persisted to the Testnet workspace.
- Pi Testnet Horizon observation reads the latest ledger and base-fee telemetry without signing or submitting transactions.
- Proposal and governance operations are simulations; they do not trigger external actions or transactions.
- Economy wallet and marketplace/rental preview interfaces remain available as read-only previews.
- Vercel Preview for the v1.0.2 branch is pinned to the Testnet Supabase URL and Pi Testnet settings. Payment and settlement flags remain false.
- Official Pi SDK API 2.0 is loaded from https://sdk.minepi.com/pi-sdk.js. Protocol 28 is the target Core Protocol version, not the SDK API version.

## Testnet-only execution guard

The agent-workbench simulation gate is pinned to the exact Supabase project host mlrbbnjoczpfmbgewgrm.supabase.co. If PI_NETWORK is present in the Edge Function environment, it must equal Pi Testnet. The gate also requires all payment, entitlement, Mainnet-approval, and PFO marketplace-settlement flags to remain off.

This guard deliberately does not rely on a Vercel-only flag being present in the Supabase Edge Function environment. Mainnet is a separate application, database, and deployment and was not changed by this release candidate.

## Explicitly not enabled or not claimed

- Pi payment execution, transfers, payouts, paid subscription charges, or entitlement grants are not enabled by this candidate.
- PFO marketplace settlement, paid rentals, paid purchases, creator earnings settlement, and real reward payouts are not enabled. Wallet and marketplace screens are previews only.
- No FPO token issuance, token conversion, bridge, or minting is enabled by this candidate.
- No application-owned Soroban smart contract has been deployed by this candidate. CI compilation and tests of the pinned official Pi subscription contract source do not constitute deployment.
- No autonomous signing, private-key storage, or Mainnet transaction is enabled.
- Agents are bounded read-only research simulations, not autonomous production agents, verified emergency alerts, calibrated forecasts, or execution bots.

## Five acceptance checks before publishing the stable v1.0.2 GitHub release

1. **Reachability:** the canonical application root and /api/health return HTTP 200, the official Pi SDK is served, and the PiNet wrapper points to the canonical app.
2. **Pi Browser identity:** a real Testnet account signs in inside Pi Browser and the server verifies the signed identity with Pi.
3. **Agent lifecycle:** using that authenticated Testnet identity, create and run an enabled agent; verify a persisted result with execution_mode=simulation, zero external actions, and zero submitted transactions.
4. **Economy preview:** using the same authenticated Testnet identity, verify the wallet summary and marketplace/rental previews; confirm no fabricated balance, no ledger settlement, and all payment/PFO settlement flags remain false.
5. **Contract/network evidence:** the official Testnet contract build and upstream tests pass, and any app-owned contract or FPO asset claimed as deployed has a verified Testnet address and network read-back. A compile-only result must not be marked as a deployment.

## Current evidence at candidate merge

- The Testnet catalog migration is applied to project mlrbbnjoczpfmbgewgrm. It enables only the four named prototype/demo templates and leaves their mainnet_enabled values false.
- The Testnet agent-workbench Edge Function is active at version 8. An unauthenticated POST is rejected with HTTP 401, as intended. This confirms the endpoint is live and guarded; it does not replace an authenticated Pi Browser agent run.
- GitHub Actions CI for the merged commit passed: ESLint, 177 unit tests, TypeScript, Supabase Deno checks, Next.js production build, official subscription contract WASM build, upstream tests, and artifact verification.
- Vercel production deployment for the Testnet app is READY. The canonical root and /api/health return HTTP 200; the CSP permits *.pinet.com and *.minepi.com framing.
- The current Testnet wallet summary returns zero balances. Testnet wallet, economy-ledger, PFO-grant, marketplace-listing, rental, and sale row counts are zero. No dummy credits or fabricated marketplace activity were created.
- Real Pi Browser identity, an authenticated create/run session, and authenticated marketplace preview evidence still require a Testnet Pioneer session.
- No FPO asset or application-owned contract deployment has been verified. The separate FPO issuance workflow is manual, requires explicit Testnet scope confirmation and issuer/distributor secrets, and was not run.

## Network separation

- Testnet Supabase: mlrbbnjoczpfmbgewgrm
- Mainnet Supabase: separate project; not modified.
- No Mainnet user data, entitlements, balances, wallet state, payment records, or signer material are copied to Testnet.

## Stable release rule

The GitHub v1.0.2 stable release workflow is a manual dispatch and publishes only when all five acceptance inputs are marked passed. The release tag must not be published while Pi Browser identity, authenticated agent lifecycle, or economy preview remains unverified.

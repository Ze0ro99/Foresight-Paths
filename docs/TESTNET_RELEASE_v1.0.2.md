# Foresight Paths — Testnet v1.0.2 candidate

**Release channel:** Pi Testnet only  
**Application version:** 1.0.2  
**Pi JavaScript SDK API:** 2.0  
**Pi Core Protocol target:** 28  
**Testnet application:** https://foresight-paths-observatory.vercel.app  
**PiNet listing:** https://fpo1660.pinet.com  
**Repository:** https://github.com/Ze0ro99/Foresight-Paths

## Delivered to the Testnet environment

- Corrected and deployed the Testnet agent-workbench eligibility path.
- Enabled four reviewed, credential-free demo/prototype templates for Testnet only: Cyber Threat Watch, Global Disaster Watch, News Source Verifier, and Pi Testnet Observer.
- Synced the deployed Edge Function source and its helper modules into the repository.
- Added a Testnet-specific execution allowlist and payment/settlement restrictions.
- Added five release acceptance gates before publishing the stable v1.0.2 GitHub release.
- Verified the public Testnet app, health endpoint, PiNet listing, and Pi Testnet Horizon endpoint return HTTP 200.
- CI validation and the pinned official Pi subscription-contract build/tests pass on the merge commit.

## Current engine coverage

The Testnet data layer currently has seven enabled source registrations, with news and hazard ingestion running. Feed counts vary by refresh. Risk-assessment and scenario-snapshot tables currently contain no records, so risk scoring and future-scenario generation are not yet verified as operational. Gemini is configured but the health endpoint does not perform a live provider test. Pi identity and authenticated agent execution still require a real Pi Browser session.

## Economy and contracts

The internal PFO wallet summary and marketplace preview functions are present. At this stage, the Testnet economy ledger and Hermes reward ledger are empty, marketplace listings are empty, and the Hermes reward policy remains disabled. No live Pi payment, PFO settlement, reward payout, token mint, or withdrawal is enabled.

The CI pipeline compiles and tests the pinned official Pi subscription contract source. PiRC2's setup guide identifies the official subscription contract on Pi Testnet; a live on-chain read-back is still required for acceptance. This does not mean that the application's own FPO asset/SAC or any new FPO contract has been deployed. Deploying the separate FPO Testnet asset requires a confirmed Testnet issuer/distributor wallet and explicit supply approval.

## Safety boundary

The Testnet simulation gate requires the exact Supabase project host mlrbbnjoczpfmbgewgrm.supabase.co, PI_NETWORK=Pi Testnet, and PI_DIRECT_TESTNET_ENABLED=true. Payment execution, payment-intent ledger, paid entitlements, Mainnet approval, and PFO marketplace settlement must remain disabled.

The Testnet workbench may persist sandbox records in the Testnet database, but must not submit blockchain transactions, charge Pi, transfer balances, mint tokens, grant paid entitlements, or execute external actions.

## Stable release status

This is a deployed Testnet candidate, not the final published v1.0.2 GitHub release. The stable release remains gated on five acceptance checks documented in docs/TESTNET_V1.0.2_ACCEPTANCE.md. Pi Browser identity, agent lifecycle, economy preview, and on-chain contract evidence must be verified before publishing the stable release.

## Network separation

- Testnet Supabase: mlrbbnjoczpfmbgewgrm
- Mainnet Supabase and Mainnet Vercel project: untouched by this release.
- No Mainnet user data, wallet state, subscription records, balances, or entitlements are copied to Testnet.

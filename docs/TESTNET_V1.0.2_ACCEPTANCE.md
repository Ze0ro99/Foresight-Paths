# v1.0.2 Testnet acceptance record

Updated: 2026-12-12 UTC  
Release channel: Pi Testnet only  
Application commit: faefd272c823811502f78a9404d8c55e69832cdc

| Gate | Required evidence | Current status |
|---|---|---|
| 1. Reachability | Testnet app root, /api/health, PiNet listing, Pi SDK load, and Horizon network/protocol reachability | PASS — Vercel app and /api/health returned HTTP 200; PiNet listing returned HTTP 200 and contained the app bundle and Pi SDK preload; Pi Testnet Horizon root and /ledgers returned HTTP 200 and reported network_passphrase=Pi Testnet, current_protocol_version=30; Vercel reported no runtime errors in the last 24h. |
| 2. Pi Browser identity | A real Testnet Pi Browser session; server validates the Pi identity token against /v2/me | PENDING — external browser scrape cannot substitute for an authenticated Pi Browser session. |
| 3. Agent and risk/scenario engines | Create and run an enabled Testnet agent; verify a persisted simulation, plus a source-linked risk assessment and scenario snapshot with disclosed methodology and uncertainty | PENDING — Testnet migration is recorded and Edge Function agent-workbench v9 is ACTIVE. Four reviewed templates are Testnet-enabled and Mainnet-disabled. Seven sources are enabled; news and hazard ingestion is running. Risk assessments and scenario snapshots currently contain zero records, so those engines are not yet verified. A Pi-authenticated run is also required. |
| 4. Economy and rewards | Wallet, marketplace/rental preview, and Hermes receipt-verification flow work for one Testnet UID; verify no fabricated balance and no unauthorized settlement | PENDING — wallet-summary RPC and pricing/preview functions exist and return a zero balance for an empty wallet. Economy/Hermes ledgers and marketplace listings are empty. Hermes receipt-verification runtime is not deployed and its reward policy remains disabled. No Pi payment or PFO settlement is enabled. A Pi-authenticated test and receipt-verification implementation are still required. |
| 5. Contract/network evidence | Official Pi Testnet subscription contract is read back on-chain at the expected address/network; any separate FPO asset deployment is explicitly approved and Testnet-only | PARTIAL — CI builds and tests the pinned official Pi subscription contract (Soroban SDK 22.0.0); the release workflow now checks that Horizon still reports Pi Testnet protocol 30 before publishing; official PiRC2 setup guide identifies contract CCUF75B6W3HRJTJD6O7OXNI72HGJ7DERZ5MUNOMFMSK23ME5GUIKPFYV on Pi Testnet and Horizon responds. A live contract read-back has not yet been recorded. The separate FPO asset/SAC is not deployed and remains behind explicit supply/issuer approval. |

## Deployment evidence

- GitHub PR #40 was merged into Testnet repository main.
- Merge commit: faefd272c823811502f78a9404d8c55e69832cdc.
- PR #41 merged: explicit PI_NETWORK and PI_DIRECT_TESTNET_ENABLED checks are enforced by agent-workbench v9.
- GitHub Actions workflow lint: PASS; FPO issuance workflow now runs its guard successfully on main and skips deployment unless explicitly authorized.
- GitHub CI validation on the latest Testnet source: PASS; official contract test job is completing.
- Vercel Testnet production deployment for the merge commit: READY.
- Testnet Supabase project: mlrbbnjoczpfmbgewgrm.
- Migration enable_testnet_read_only_agent_templates is present in Supabase migration history (20261212141106).
- Supabase Edge Function agent-workbench v9 is ACTIVE; deployed index.ts exactly matches the merged repository source.
- Mainnet Supabase, Mainnet Vercel project, Mainnet wallets, payments, and entitlements were not modified.

## Testnet-only execution boundary

Testnet simulation mode is selected only for the exact Testnet Supabase project host mlrbbnjoczpfmbgewgrm.supabase.co with PI_NETWORK=Pi Testnet and PI_DIRECT_TESTNET_ENABLED=true. Payment, payment-intent ledger, entitlement, Mainnet-approval, and PFO-settlement flags must remain disabled.

The Testnet workbench may save sandbox records (agents, simulation runs, proposals/votes, previews and creator drafts) in the Testnet database. It must not submit blockchain transactions, charge Pi, transfer balances, mint tokens, grant paid entitlements, or execute external actions.

## Release gate

The stable GitHub release v1.0.2 is intentionally not published yet. The release workflow requires all five gates to be marked passed after the evidence above is collected. Do not mark gates 2–5 passed based on a build, a public scrape, or a source-code review alone.

## Outstanding work

1. Complete Pi Browser Testnet authentication and agent create/run verification.
2. Verify wallet and marketplace preview endpoints using the same authenticated Testnet identity.
3. Decide separately whether to deploy the FPO Testnet asset/SAC; this requires a confirmed Testnet issuer/distributor wallet and explicit supply approval. Do not infer those values or use Mainnet keys.
4. Implement and deploy the missing Hermes runtime receipt-verification path before enabling Hermes rewards.
5. Add risk-assessment and scenario-generation jobs before describing the risk/forecast engines as fully operational.

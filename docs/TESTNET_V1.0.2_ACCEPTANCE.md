# v1.0.2 Testnet acceptance record

Updated: 2026-12-13 UTC  
Release channel: Pi Testnet only  
Application commit: 8deb416d8a0133c6628b9c09ddc17f92bf6518d3

| Gate | Required evidence | Current status |
|---|---|---|
| 1. Reachability | Production app root, /api/health, live global map and read-only Testnet Horizon fee endpoint | PASS — Vercel Testnet Production deployment for commit 8deb416d is READY at https://foresight-paths-observatory.vercel.app. The Arabic RTL homepage, /api/health, /api/global-sense and /api/pi/testnet-fee returned HTTP 200. The map persisted 8 USGS and 6 NASA EONET source records (coverage remains partial). Horizon returned ledger 28203299 and base fee 100000 stroops (0.01 Pi) with read-only/no-signing mode. Health confirms server-key format valid, but it is configuration status, not a test of third-party credentials or an authenticated Pi Browser identity. |
| 2. Pi Browser identity | A real Testnet Pi Browser session; server validates the Pi identity token against /v2/me | PENDING — external browser scrape cannot substitute for an authenticated Pi Browser session. |
| 3. Agent and risk/scenario engines | Create and run an enabled Testnet agent; verify a persisted simulation, plus a source-linked risk assessment and scenario snapshot with disclosed methodology and uncertainty | PENDING — Testnet migration is recorded and Edge Function agent-workbench v9 is ACTIVE. Four reviewed templates are Testnet-enabled and Mainnet-disabled. Seven sources are enabled; news and hazard ingestion is running. Risk assessments and scenario snapshots currently contain zero records, so those engines are not yet verified. A Pi-authenticated run is also required. |
| 4. Economy and rewards | Wallet, marketplace/rental preview, and Hermes receipt-verification flow work for one Testnet UID; verify no fabricated balance and no unauthorized settlement | PENDING — wallet-summary RPC and pricing/preview functions exist and return a zero balance for an empty wallet. Economy/Hermes ledgers and marketplace listings are empty. Hermes receipt-verification runtime is not deployed and its reward policy remains disabled. No Pi payment or PFO settlement is enabled. A Pi-authenticated test and receipt-verification implementation are still required. |
| 5. Contract/network evidence | Official Pi Testnet subscription contract is read back on-chain at the expected address/network; PFO/PFOs remain internal application units; no separate blockchain asset is issued | PARTIAL — the official subscription contract was invoked through `https://rpc.testnet.minepi.com` with network passphrase `Pi Testnet` and `--send=no`; `version()` returned exactly `1`, matching the pinned PiNetwork/SmartContracts source. CI also compiled the WASM and passed the upstream contract tests. No PFO/PFOs blockchain asset or SAC exists in this product. The former experimental FPO asset issuance workflow is being retired; internal PFO ledger work remains separately gated. |

## Deployment evidence

- PR #43 merged the cross-spawn 7.1.2 security update and explicit `next build --webpack` compatibility for Next.js 16.5.0.
- Merge commit: 8deb416d8a0133c6628b9c09ddc17f92bf6518d3.
- GitHub CI run #409: PASS — workflow lint, ESLint, unit tests, TypeScript, Deno Edge checks, Next.js production build, official subscription contract WASM build/tests and read-only deployed contract version check.
- Vercel Testnet Production deployment for the exact merge commit: READY and aliased to https://foresight-paths-observatory.vercel.app.
- Production HTTP smoke: `/`, `/api/health`, `/api/global-sense` and `/api/pi/testnet-fee` all returned HTTP 200.
- Testnet Horizon fee read-back: ledger 28203299, base fee 100000 stroops (0.01 Pi), read-only.
- No FPO asset workflow is authorized. PFO/PFOs are internal app units; the previous experimental blockchain-asset issuance path is retired.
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

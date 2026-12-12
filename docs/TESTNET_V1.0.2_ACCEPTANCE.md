# v1.0.2 Testnet acceptance record

Last evidence refresh: 2026-12-12. This record distinguishes endpoint/build checks from authenticated Testnet user checks.

| Gate | Evidence required | Status | Observed evidence |
|---|---|---|---|
| 1. Reachability | Canonical root and /api/health HTTP 200; Pi SDK served; PiNet wrapper points to canonical app | PASS | Vercel production deployment READY; root and health HTTP 200; official Pi SDK script present; CSP allows *.pinet.com and *.minepi.com; PiNet wrapper has the canonical Vercel iframe source. |
| 2. Pi Browser identity | Real Testnet Pi Browser login; server verifies Pi identity /v2/me | PENDING | No authenticated Pi Browser session was available to this check. The Edge Function correctly rejects an unauthenticated POST with HTTP 401. |
| 3. Agent lifecycle | Create and run an enabled agent with the authenticated Testnet UID; verify saved simulation, zero external actions, zero submitted transactions | PARTIAL | Migration enabled four Testnet-only templates; Edge Function v8 deployed and guarded; CI unit tests pass. A real authenticated create/run and persisted run-history record remain unverified. |
| 4. Economy preview | Wallet summary and marketplace/rental previews work for the same Testnet UID; no fabricated balance; settlement disabled | PARTIAL | Read-only wallet summary returns zero balances without creating a wallet row. Testnet wallets, economy ledger, grants, listings, prices, rental entitlements, and sales all currently have zero rows. Authenticated marketplace/rental preview remains unverified. PFO settlement and Pi payments remain disabled. |
| 5. Contract/network | Official Testnet contract compile/tests plus verified app-owned contract address/network read-back if claiming deployment | PARTIAL | CI successfully compiled the pinned official Pi subscription WASM, passed upstream tests, and verified the artifact. No app-owned Soroban contract address, FPO SAC address, or token issuance was verified. |

## Verified implementation state

- Testnet Supabase project: mlrbbnjoczpfmbgewgrm.
- agent-workbench Edge Function: ACTIVE, version 8, verify_jwt=false because it performs Pi identity verification itself.
- Enabled Testnet templates: cyber-threat-watch, global-disaster-watch, news-source-verifier, pi-testnet-observer.
- For all four enabled templates: mainnet_enabled=false, requires_external_credentials=false, capability is prototype or demo.
- Agent execution is limited to read-only/simulation actions. No transaction signing or external action is performed.
- Payment, entitlement, Mainnet-approval, and PFO marketplace-settlement flags remain false.
- Mainnet project and database were not modified.

## Stable release blockers

- Do not publish the stable v1.0.2 GitHub release until gates 2, 3, and 4 have authenticated Testnet evidence and gate 5 is fully evidenced for the specific contract/token deployment being claimed.
- A successful contract compilation/test is not proof of deployment.
- Do not enable Pi transfers, PFO settlement, reward payouts, or minting to make the checklist appear complete.

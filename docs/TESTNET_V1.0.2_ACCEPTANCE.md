# v1.0.2 Testnet acceptance record

Record evidence for each gate. Do not mark a check passed from a local build alone.

| Gate | Required evidence | Current status |
|---|---|---|
| 1. Reachability | Public root and /api/health HTTP 200; Pi SDK script served | PASS — Vercel diagnostic returned HTTP 200 on 2026-12-12 |
| 2. Pi Browser identity | Testnet Pi Browser login; server verifies /v2/me for the signed-in account | PENDING — requires live Pi Browser session |
| 3. Agent lifecycle | Create and run one enabled Testnet agent; verify saved run has execution_mode=simulation, 0 external actions and 0 transactions | PENDING — after Testnet catalog migration and Edge Function deployment |
| 4. Economy preview | Wallet summary and market/rental preview work for the same Testnet UID; no fake balance; settlement flag is false | PENDING — requires authenticated Testnet session |
| 5. Contract/network evidence | Official contract build/tests and Testnet contract/address/network check; no Mainnet signing | PARTIAL — CI build/tests succeeded; app-specific deployment/read-back not verified |

## Non-negotiable safeguards

- Keep PI_PAYMENTS_ENABLED, PI_PAYMENT_INTENT_LEDGER_READY, PI_ENTITLEMENT_LEDGER_ENABLED, PI_MAINNET_PAYMENTS_APPROVED, and PFO_MARKETPLACE_SETTLEMENT_ENABLED disabled.
- Never use a Mainnet wallet, contract address, or database in this Testnet test.
- No real Pi transfer, token mint, reward payout, or external transaction is part of this candidate.
- Only change a gate to PASS after the listed evidence has been observed and recorded.

# PFO/PFOs Testnet Economy — Internal Units Only

## Naming contract

The application economy uses **PFO** for one internal unit and **PFOs** for plural units. There is no FPO symbol or FPO blockchain token. Do not create a Stellar/Pi asset, Soroban SAC, Pi metadata currency entry, issuer/distributor workflow, or token-logo branding for FPO.

PFO/PFOs are application-internal accounting units—not Pi, a public wallet asset, an independently transferable cryptocurrency, or a promised redeemable/investment product. The Testnet app must use isolated database records and sandbox fixtures to develop the internal economy.

## Testnet scope

- Separate Testnet Supabase only; never connect this internal-unit work to Mainnet ledgers or credentials.
- PFO/PFOs balance is calculated from auditable internal ledger entries; never fabricate a wallet balance.
- PFO unit pricing, top-ups, rental charges, creator rewards and settlement remain disabled until policy, authenticated identity, idempotency, reconciliation, and refund/expiry tests are approved.
- Testnet UI may show clearly labeled mock/preview calculations, but must not imply a live Pi payment, blockchain issuance, transferable token, redemption, or paid entitlement.
- The official Pi subscription contract is an independent Pi protocol contract. Its read-only version check does not create, issue, or represent PFO/PFOs.

## Required tests before activating internal PFOs

1. Authenticated Testnet UID ownership and cross-user isolation.
2. Zero balance when no verified ledger entries exist.
3. Integer-safe accounting and exact idempotent credit/debit/reversal.
4. Prevent replay, duplicate receipts, heartbeat-based reward, client-asserted task rewards, and unauthorized transfers.
5. Creator ownership/consent and rental entitlement expiry.
6. Read-only preview remains read-only; no Pi transaction or external action is submitted.
7. Mainnet configuration and production ledgers remain untouched.

## Current release status

PFO/PFOs internal economy remains simulation/preview only. No PFO top-up, transfer, reward, redemption, cash-out, blockchain token issuance, or live marketplace settlement is enabled. The old experimental FPO blockchain issuance workflow is retired and must not be reintroduced.

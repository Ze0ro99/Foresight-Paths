# Foresight-Paths V1 Release Architecture & Audit Inventory

## 1. Added Supabase Migration Schema
File: `supabase/migrations/20261123010000_v1_fee_router_marketplace_governance.sql`
- `public.marketplace_assets` — Developer & catalog agents/contracts/subscriptions (`private | for_rent | votable`, `price_pi numeric(30,7)`).
- `public.governance_proposals` & `public.governance_votes` — Dual-track governance (`pioneer_vote` | `team_urgent`) with `unique(proposal_id, pi_user_uid)` Sybil enforcement.
- `public.app_inspection_reports` — Non-sensitive HTTPS inspection summary snapshots.
- `private.prepaid_balances` & `private.x402_batch_vouchers` — Private prepaid credit & off-chain batch settlement tracking, accessible only via hardened `service_role` RPCs (`get_or_init_prepaid_balance`, `charge_micro_service_from_prepaid`, `record_governance_vote`).

## 2. Backend API Routes (Vercel & Local Next.js 15)
- `GET/POST /api/pi/fee-router` — Queries live Pi Testnet Horizon `base_fee_in_stroops`, routes `< 0.01 Pi` vs `>= 0.01 Pi` automatically, generates Stellar SDK `TransactionBuilder({ fee: baseFee })` specs, and processes idempotent authenticated prepaid/x402 voucher operations.
- `GET/POST /api/marketplace` — Dual-path Pi-only marketplace (user concern filtering + auto-generated hazard bundles), developer custom Pi pricing down to `0.0000001 Pi`, visibility toggles, and Stage-1 `95% / 5%` credit ledger split.
- `POST /api/app-inspector` — Strict SSRF-guarded server inspection (HTTPS-only, DNS/IP private & metadata blocklist, step-by-step redirect re-validation, 256 KB read cap) auditing Pi SDK, Privacy/Terms, and Pi trademark compliance.
- `GET/POST /api/governance` — Live Horizon + x402 bottleneck monitor with auto-proposals, Pi `/v2/me` Sybil-safe Pioneer voting, and server-credential gated (`GOVERNANCE_ADMIN_KEY`) Team Urgent activation track.
- `GET /privacy` & `GET /terms` — Real Privacy Policy and Terms of Use pages with Pi trademark attribution.

## 3. Compliance & Trademark Notice
> Pi, Pi Network and the Pi logo are trademarks of the Pi Community Company.

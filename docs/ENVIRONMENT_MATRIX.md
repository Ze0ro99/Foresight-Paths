# Testnet / Development Environment Matrix

**Snapshot:** 2026-12-19 (UTC; deployment and environment state checked against live GitHub, Vercel and Supabase metadata).  
**Repository:** `Ze0ro99/Foresight-Paths`  
**Rule:** this document records observed configuration only. Secret values, user identities, payment records and wallet material are deliberately excluded.

## 1. Source repository

| Item | Observed value |
|---|---|
| Default branch | `main` |
| Main SHA at snapshot | `24248260550a6655b70bb49096581e3bb391e2fe` |
| Package version | `1.0.2` |
| Published stable tag observed in audit | `v1.0.1` |
| Current host-session review | PR [#65](https://github.com/Ze0ro99/Foresight-Paths/pull/65), branch `fix/testnet-host-cookie-session-20261219`; open, not merged |

## 2. Application hosting

| Item | Observed value |
|---|---|
| Vercel project | `foresight-paths-observatory` |
| Vercel project ID | `prj_99wBK3tnD8KlR4qpWqBdN1weyOAF` |
| Production alias | `foresight-paths-observatory.vercel.app` |
| Latest READY production deployment | `dpl_FL8Wc7ye5NNzAo1PFdaHYhjk5ra9` |
| Production source | `main` / `24248260550a6655b70bb49096581e3bb391e2fe` |
| Latest deployment state | `READY`, target `production` |
| Last observed PR #65 Preview | `dpl_9NnPyCubC2ih34yR7s81yu14eCg6`, built from older commit `c8aee710bf8938e1b4e332ef9ea14d3d8e436d3c`; **not** the current PR head |
| Current PR #65 Preview | No exact-head READY deployment observed; Vercel reported a free deployment rate limit |

A READY deployment is not proof of Pi Browser sign-in, identity verification, or feature acceptance. The previous PR Preview is stale relative to the current PR head and must not be used as exact-head evidence.

## 3. Pi network and non-secret runtime flags

The Vercel project-wide Production configuration reported:

| Variable | Observed value |
|---|---|
| `PI_NETWORK` | `Pi Testnet` |
| `PI_SANDBOX_MODE` | `false` |
| `NEXT_PUBLIC_PI_SANDBOX_MODE` | `false` |
| `PI_DIRECT_TESTNET_ENABLED` | `true` |
| `PI_PAYMENTS_ENABLED` | `false` |
| `PI_PAYMENT_INTENT_LEDGER_READY` | `false` |
| `PI_ENTITLEMENT_LEDGER_ENABLED` | `false` |
| `PI_MAINNET_PAYMENTS_APPROVED` | `false` |

Branch-specific Preview overrides exist for older work branches. In particular, `qa/testnet-payments-20261214` has Preview-only payment flags set to `true`; those overrides are not the project-wide Production settings and must not be reused for this host-session PR.

## 4. Secret names and session configuration

Only names and target scopes were inspected; values were not decrypted. The Vercel environment response was truncated after 101 rows (26 omitted). A separate attempt to create a Production duplicate was rejected with `ENV_CONFLICT` for `PI_APP_SESSION_SECRET` on the unbranched Production target. This confirms an existing Production-target variable; no upsert/edit was performed and no value was read.

| Variable | Observed target scope | Status |
|---|---|---|
| `PI_APP_SESSION_SECRET` | Production, Preview, Development | Production presence confirmed by Vercel duplicate-variable conflict; exact production row details were not returned in truncated listing |
| `SUPABASE_SECRET_KEY` | Production, Preview, Development | Present as sensitive |
| `SUPABASE_SERVICE_ROLE_KEY` | Production, Preview, Development | Present as sensitive |
| `PI_API_KEY` | Production, Preview, Development and older branch Preview overrides | Present as sensitive |
| `GEMINI_API_KEY` | Production, Preview, Development and older branch Preview overrides | Present as sensitive |
| `PI_PORTAL_SSO_ENABLED` | Not visible in the returned rows | Unverified; listing truncated |
| `PI_PORTAL_SSO_SIGNING_PRIVATE_KEY` | Not visible in the returned rows | Unverified; listing truncated |
| `PI_PORTAL_SSO_PFO_WALLET_CLIENT_SECRET` | Not visible in the returned rows | Unverified; listing truncated |

**Acceptance gate:** `app/api/pi/auth` and `app/api/pi/session` require `PI_APP_SESSION_SECRET` to create and read the canonical encrypted HttpOnly host session. The Production-target variable exists (a duplicate create was rejected), correcting the earlier incomplete conclusion from the truncated listing. Its exact record metadata/value were not inspected. Production Pi-session authentication is still **not accepted** until a real Pi Browser sign-in, cookie hydration, reauthentication, logout/revocation and failure-path test succeeds on the current deployment. Do not create a duplicate, replace the existing value, copy a Mainnet secret, or move session state between networks.

The SSO pilot additionally requires its own owner-controlled Testnet-only key/client configuration. A code path or database migration alone does not prove SSO is enabled or deployed.

## 5. Supabase

| Item | Observed value |
|---|---|
| Testnet / Development project ref | `mlrbbnjoczpfmbgewgrm` |
| Project health | `ACTIVE_HEALTHY` |
| Database engine | PostgreSQL 17.12 |
| Latest applied migration observed | `20261219010745` |
| Edge Functions observed | `hazard-refresh`, `agent-workbench`, `news-refresh` |
| Edge Function JWT setting | All three reported `verify_jwt=false` |

Because the functions have platform JWT verification disabled, their custom Pi identity, shared-secret, network and spoofed-UID controls must be explicitly reviewed and tested. Do not compensate for missing policies by granting public access to private or financial tables. No migration or function deployment was performed while preparing this matrix.

## 6. Deployment and data boundaries

- This repository is the Pi Testnet/Development application. It must use only the Testnet Pi network and `mlrbbnjoczpfmbgewgrm`.
- The Mainnet Cloudflare Workers and Mainnet Supabase project are not Testnet hosting or Testnet data stores.
- Keep the Mainnet and Testnet sessions, SSO signing keys, Pi app IDs, payment intents, ledger rows, wallet state and entitlements completely separate.
- No real Mainnet payment, payout, signing, paid x402 execution, marketplace settlement or PFO conversion is permitted in Testnet development checks.
- The Mainnet Worker Preview configuration is separately network-scoped; it is not proof of a dedicated Testnet production Worker.
- Secret names may be recorded in this file; secret values must never be committed.

## 7. Acceptance gates still open

1. Verify the existing Testnet Vercel Production `PI_APP_SESSION_SECRET` through a non-decrypting record query if available, then validate canonical session behavior in Pi Browser without exposing or replacing the value.
2. Confirm whether the Testnet SSO feature flag and signing/client credentials should be enabled; validate exact origin, callback, audience, network, key rotation and session revocation before enabling.
3. Obtain a READY Vercel Preview built from the exact current PR #65 head.
4. Complete real Pi Browser Testnet sign-in, reload/hydration, same-user reauthentication, account switch, invalid-token rejection, logout/revocation, host outage, origin mismatch, cross-user marketplace ownership and duplicate-vote tests.
5. Review custom auth on every `verify_jwt=false` Edge Function.

This matrix is an audit snapshot, not a declaration that all services are accepted. Update it whenever a project, deployment, environment flag, migration or secret scope changes.
